"""Gradio app. Serves the web client through named API endpoints that take and return JSON strings."""
import base64
import html
import io
import json
import os
import time

# ZeroGPU patches torch, so this import has to come first.
try:
    import spaces
except ImportError:  # local run without ZeroGPU
    spaces = None

import gradio as gr

import main as models
from companion import agent, delivery, llm, space_llm, speech, voice
from companion.llm import providers
from companion.signals import MAX_SENTENCES, analyse, split


def gpu(seconds):
    return spaces.GPU(duration=seconds) if spaces else (lambda fn: fn)


MAX_TRANSCRIPT = 60_000
GPU_SENTENCES = 150  # shorter transcripts are quick on CPU and keep the daily GPU quota

models.load_models_sync()
speech.warm_up()


@gpu(25)
def _generate(messages: list, temperature: float) -> str:
    return space_llm.generate(messages, temperature)


if spaces and os.getenv("SPACES_ZERO_GPU"):
    try:
        space_llm.load()
        llm.built_in = _generate
        print("Built-in language model ready")
    except Exception as error:  # the rest of the app still works
        print("Built-in language model not loaded:", type(error).__name__, error)
    try:
        voice.load()
        print("Expressive voice ready")
    except Exception as error:  # replies fall back to the lighter voices
        print("Expressive voice not loaded:", type(error).__name__, error)


def _seconds(lines: list, *_) -> int:
    """GPU time to reserve. Asking for less keeps a visitor's daily quota usable for longer."""
    return min(40, 12 + sum(len(line["text"]) for line in lines) // 25)


@gpu(_seconds)
def _perform(lines: list, language: str, name: str):
    yield from voice.generate(lines, language, name)


@gpu(60)
def _analyse_on_gpu(text: str) -> dict:
    import torch
    return analyse(text, "cuda" if torch.cuda.is_available() else "cpu")


def run_inference_gradio(text: str) -> str:
    """Analyse a transcript."""
    text = (text or "")[:MAX_TRANSCRIPT]
    result = _analyse_on_gpu(text) if len(split(text)) > GPU_SENTENCES else analyse(text)
    if len(result["segments"]) >= MAX_SENTENCES:
        result["warnings"].append(f"Only the first {MAX_SENTENCES} sentences were analysed.")
    return json.dumps(result)


def chat(payload: str) -> str:
    """One conversation turn. Payload: message, history, profile, language, region, crisis_shown."""
    data = json.loads(payload)
    return json.dumps(agent.respond(
        data.get("message", ""), data.get("history"), data.get("profile"),
        data.get("language", ""), data.get("region", "IN"), bool(data.get("crisis_shown"))))


def transcribe(payload: str) -> str:
    """Speech to text with language detection. Payload: audio (base64), language."""
    data = json.loads(payload)
    return json.dumps(speech.transcribe(data.get("audio", ""), data.get("language", "")))


def speak(payload: str) -> str:
    """Simpler speech with no daily limit. Payload: text, language, pace, tone."""
    data = json.loads(payload)
    return json.dumps(speech.speak(
        data.get("text", ""), data.get("language", "en"), data.get("pace") or 1, data.get("tone") or delivery.DEFAULT))


def perform(payload: str) -> str:  # a generator; Gradio reads the annotation as the type of each item
    """Expressive speech, one sentence at a time. Payload: lines [{text, tone}] or text, language, voice, pace.

    Yields {index, audio (base64 MP3), pause (ms)} in order. Yields {supported: false} when this voice
    cannot be used, so the client can fall back to /speak or the device's own voice.
    """
    data = json.loads(payload)
    language = str(data.get("language") or "en").split("-")[0]
    lines = [{"text": str(l.get("text") or "")[:400], "tone": l.get("tone")} for l in (data.get("lines") or []) if isinstance(l, dict)]
    lines = [l for l in lines or delivery.direct(str(data.get("text") or "")[:1500]) if l["text"].strip()][:delivery.MAX_LINES]
    if not voice.ready() or language not in voice.LANGUAGES or not lines:
        yield json.dumps({"supported": False})
        return
    import soundfile
    started = time.monotonic()
    try:
        for index, samples in _perform(lines, language, str(data.get("voice") or "")):
            tone = lines[index]["tone"] if lines[index]["tone"] in delivery.TONES else delivery.DEFAULT
            samples = voice.finish(samples, tone, float(data.get("pace") or 1))
            buffer = io.BytesIO()
            if len(samples):
                soundfile.write(buffer, samples, voice.RATE, format="MP3")
            yield json.dumps({"supported": True, "index": index, "pause": delivery.TONES[tone]["pause"],
                              "audio": base64.b64encode(buffer.getvalue()).decode()})
            print(f"Voice line {index + 1}/{len(lines)} after {time.monotonic() - started:.1f}s, {len(samples) / voice.RATE:.1f}s long")
    except Exception as error:  # usually the visitor's GPU quota
        print("Expressive voice failed:", type(error).__name__, str(error)[:300])
        yield json.dumps({"supported": False})


def summarise(payload: str) -> str:
    """Draft clinician note. Payload: history."""
    return json.dumps(agent.summarise(json.loads(payload).get("history")))


def status() -> str:
    """What this deployment can do, without exposing keys."""
    return json.dumps({
        "classifiers": models.model_a is not None and models.model_b is not None,
        "language_models": list(dict.fromkeys(p["name"] for p in providers())) + (["built-in"] if llm.built_in else []),
        # True when nothing a person says is passed to an outside AI service
        "private": all(p["name"] == "local" for p in providers()),
        "voices": sorted(speech.VOICES),
        "expressive": sorted(voice.LANGUAGES) if voice.ready() else [],
    })


def _preview(text: str) -> str:
    data = json.loads(run_inference_gradio(text))
    rows = "".join(
        f"<li>{html.escape(s['text'])} <small>({html.escape(s['condition'])}, {html.escape(s['emotion'])})</small></li>"
        for s in data["segments"])
    notes = "".join(f"<p>{html.escape(w)}</p>" for w in data["warnings"])
    return f"<h3>Risk tier: {data['overall_risk_tier']}</h3>{notes}<ul>{rows}</ul>"


with gr.Blocks(title="MindLens API") as demo:
    gr.Markdown("# MindLens API\nBackend for the MindLens web app. Not a medical device, and not for emergencies.")
    box = gr.Textbox(label="Transcript", lines=6)
    button = gr.Button("Analyse", variant="primary")
    button.click(_preview, box, gr.HTML(), api_visibility="private")
    for endpoint in (run_inference_gradio, chat, transcribe, speak, perform, summarise, status):
        gr.api(endpoint, api_name=endpoint.__name__)

if __name__ == "__main__":
    demo.queue(default_concurrency_limit=4).launch(server_name="0.0.0.0", server_port=7860)
