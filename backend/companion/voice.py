"""Asha's voice: Maya 2 Native, an expressive open speech model for English and Indian languages.

All sentences of a reply are spoken in one batch, and each is handed over as
soon as it is complete, so the first can play while the rest are generated.
Import `spaces` before this module. See vendor/maya for the model code.
"""
import os
import sys
from pathlib import Path

import numpy as np

from .delivery import DEFAULT, TONES, readable

MODEL = os.getenv("VOICE_MODEL", "maya-research/maya2-native")
REVISION = os.getenv("VOICE_REVISION") or None
RATE = 24000
FRAME = 1920  # samples per 80 ms frame
LANGUAGES = {"as", "bn", "en", "gu", "hi", "kn", "ml", "mr", "or", "pa", "ta", "te"}
VOICES = {"vaidehi": "Vaidehi", "jahnavi": "Jahnavi", "malini": "Malini", "nivedita": "Nivedita"}
TOP_K = 64
AEOS = 2048
REPEAT_WINDOW, REPEAT_PENALTY = 12, 0.8

_model = _codec = _prior = _normalise = None


def ready() -> bool:
    return _model is not None


def _vendor():
    path = str(Path(__file__).resolve().parent.parent / "vendor" / "maya")
    if path not in sys.path:
        sys.path.insert(0, path)


def _empty_backbone(path, dtype, attn):
    """The language-model body without weights, which come from the checkpoint.

    Replaces the vendored version, which relies on one release of transformers to rebuild
    the rotary position buffers. Making a fresh rotary module works across releases.
    """
    import torch
    from transformers import AutoConfig, AutoModelForCausalLM
    config = AutoConfig.from_pretrained(path)
    with torch.device("meta"):
        body = AutoModelForCausalLM.from_config(config, dtype=dtype, attn_implementation=attn)
    body = body.to_empty(device="cpu")
    for module in body.modules():
        if "inv_freq" in dict(module.named_buffers(recurse=False)):
            fresh = type(module)(config=module.config)
            for name, buffer in fresh.named_buffers(recurse=False):
                setattr(module, name, buffer)
    body.tie_weights()
    return body


def load():
    """ZeroGPU expects models to be placed on "cuda" while the app starts."""
    global _model, _codec, _prior, _normalise
    _vendor()
    import torch
    from huggingface_hub import snapshot_download
    from maya3.guards import DurationPrior
    from maya3.text import normalise_text
    from transformers import MimiModel
    from tts.model import backbone
    from tts.model.load_s3 import load_model_for_eval
    backbone._lm_from_config = _empty_backbone

    folder = snapshot_download(MODEL, revision=REVISION, allow_patterns=["*.safetensors", "*.index.json", "*config.json", "backbone/*"])
    model, _ = load_model_for_eval(folder, require_anchor=True, verbose=False)
    codec = MimiModel.from_pretrained("kyutai/mimi").to("cuda").eval()
    _prior, _normalise = DurationPrior(), normalise_text
    _codec = codec
    _model = model.to(torch.bfloat16).to("cuda").eval()


def prompt(text: str, language: str, voice: str) -> str:
    """The named-voice format the model was trained on."""
    return f"{{{VOICES.get(voice, VOICES['vaidehi'])}}}: {text}"


def _embed_prompts(texts, language, voice):
    """Left-padded prompt embeddings and mask for a batch of lines."""
    import torch
    ids, tokenizer = _model.backbone.token_ids, _model.backbone.tokenizer
    rows = [[ids[f"<|lang:{language}|>"], *tokenizer(prompt(t, language, voice), add_special_tokens=False)["input_ids"],
             ids["<|audio|>"]] for t in texts]
    width = max(map(len, rows))
    tokens = torch.tensor([[0] * (width - len(r)) + r for r in rows], device="cuda")
    mask = torch.tensor([[0] * (width - len(r)) + [1] * len(r) for r in rows], device="cuda")
    embedded = _model.backbone.embed_text(tokens)
    # No reference recording is used, so the speaker slot carries the model's "no speaker" vector.
    empty = torch.zeros(len(rows), 1, 192, device="cuda")
    anchor = _model.speaker_anchor(empty, null_mask=torch.ones(len(rows), dtype=torch.bool, device="cuda"))
    embedded[:, -1] += anchor.to(embedded.dtype)
    return embedded, mask


def _depth(size: int):
    """The model's own depth decoder, run step by step instead of as a recorded CUDA graph."""
    import torch
    from serve.fast_depth import FastDepth
    decoder = FastDepth(_model, max_slots=1, seed=torch.seed() % (2 ** 31 - 1))
    memory = _model.depth.null_mem.detach()
    decoder.set_speaker(0, memory, torch.ones(1, 1, dtype=torch.bool, device="cuda"))
    slots = torch.zeros(size, dtype=torch.long, device="cuda")
    return lambda hidden, first: decoder._compute(slots, hidden.to(decoder.dtype), first)


def generate(lines: list[dict], language: str, voice: str = "vaidehi"):
    """Yield (index, samples) in order. Each line is {"text", "tone"}."""
    import torch
    texts = [_normalise(readable(line["text"]), language) for line in lines]
    size = len(texts)
    expected = [_prior.expected_s(t, language) * 12.5 for t in texts]
    shortest = torch.tensor([max(5, int(0.4 * e)) for e in expected], device="cuda")
    longest = [_prior.cap_frames(t, language) for t in texts]
    warmth = torch.tensor([TONES.get(l.get("tone"), TONES[DEFAULT])["warmth"] for l in lines], device="cuda")[:, None]

    with torch.inference_mode():
        embedded, mask = _embed_prompts(texts, language, voice)
        depth = _depth(size)
        hidden, past = _model.backbone(embedded, attention_mask=mask, use_cache=True)
        hidden = hidden[:, -1]
        frames, lengths, sent = [], [None] * size, 0
        hazard = torch.zeros(size, device="cuda")
        recent = torch.full((size, REPEAT_WINDOW), AEOS + 1, device="cuda")
        for step in range(max(longest)):
            logits = _model.backbone.cb0_logits(hidden).float()
            seen = torch.zeros(size, AEOS + 2, device="cuda").scatter_(1, recent, 1.0)
            seen[:, AEOS] = 0
            logits = (logits - REPEAT_PENALTY * seen[:, :AEOS + 1]) / warmth
            edge = logits.topk(TOP_K, -1).values[:, -1:]
            chances = logits.masked_fill(logits < edge, -float("inf")).softmax(-1)
            # The line ends when stopping is the likeliest choice, or has been likely for a while.
            end = chances[:, AEOS]
            active = step >= shortest
            hazard = torch.where(active, 1 - (1 - hazard) * (1 - end), hazard)
            stop = (active & ((chances.argmax(-1) == AEOS) | (end >= 0.35) | (hazard >= 0.6))).tolist()
            for row in range(size):
                if lengths[row] is None and (stop[row] or step >= longest[row]):
                    lengths[row] = step
            while sent < size and lengths[sent] is not None:
                yield sent, _decode(frames, sent, lengths[sent])
                sent += 1
            if sent == size:
                return
            chances[:, AEOS] = 0
            first = torch.multinomial(chances.clamp_min(0) + 1e-12 * (chances > 0), 1).squeeze(-1)
            recent = torch.cat([recent[:, 1:], first[:, None]], 1)
            codes, feedback = depth(hidden, first)
            frames.append(codes)
            mask = torch.cat([mask, mask.new_ones(size, 1)], 1)
            hidden, past = _model.backbone(feedback[:, None].to(embedded.dtype), attention_mask=mask,
                                           past_key_values=past, use_cache=True)
            hidden = hidden[:, -1]
        for row in range(sent, size):
            yield row, _decode(frames, row, lengths[row] if lengths[row] is not None else len(frames))


def _decode(frames, row, length) -> np.ndarray:
    import torch
    if not length:
        return np.zeros(0, np.float32)
    codes = torch.stack([f[row] for f in frames[:length]], -1)[None]
    return _codec.decode(codes).audio_values[0, 0].float().cpu().numpy()


def finish(samples: np.ndarray, tone: str, pace: float = 1.0) -> np.ndarray:
    """Trim silence, even out loudness, and apply the tone's tempo."""
    shape = TONES.get(tone, TONES[DEFAULT])
    if not len(samples):
        return samples
    window = RATE // 50
    level = np.sqrt(np.convolve(samples ** 2, np.ones(window) / window, "same"))
    loud = np.flatnonzero(level > max(0.004, level.max() * 0.02))
    if not len(loud):
        return np.zeros(0, np.float32)
    margin = RATE // 16
    samples = samples[max(0, loud[0] - margin):loud[-1] + 2 * margin].astype(np.float32)
    speech = samples[np.abs(samples) > 0.01]
    target = 0.085 * 10 ** (shape["gain"] / 20)
    gain = min(target / (np.sqrt(np.mean(speech ** 2)) + 1e-6), 0.95 / (np.abs(samples).max() + 1e-6)) if len(speech) else 1
    samples = _tempo(samples * gain, max(0.8, min(1.2, shape["tempo"] * pace)))
    fade = min(len(samples) // 4, RATE // 100)
    ramp = np.linspace(0, 1, fade, dtype=np.float32)
    samples[:fade] *= ramp
    samples[-fade:] *= ramp[::-1]
    return samples


def _tempo(samples: np.ndarray, speed: float) -> np.ndarray:
    """Change speed without changing pitch."""
    if abs(speed - 1) < 0.01:
        return samples.copy()
    import av
    graph = av.filter.Graph()
    source = graph.add_abuffer(format="flt", sample_rate=RATE, layout="mono", time_base="1/24000")
    tempo = graph.add("atempo", f"{speed:.3f}")
    sink = graph.add("abuffersink")
    source.link_to(tempo)
    tempo.link_to(sink)
    graph.configure()
    frame = av.AudioFrame.from_ndarray(samples[None].astype(np.float32), format="flt", layout="mono")
    frame.sample_rate, frame.pts = RATE, 0
    source.push(frame)
    source.push(None)
    chunks = []
    while True:
        try:
            chunks.append(sink.pull().to_ndarray().reshape(-1))
        except (av.error.EOFError, av.error.BlockingIOError):
            break
    return np.concatenate(chunks).astype(np.float32) if chunks else samples.copy()
