"""Transcript analysis: both fine-tuned classifiers plus the safety rules.

The classifiers are English-only and were trained on social media posts, so their
output is a trend signal for a clinician and never a diagnosis or the sole risk check.
"""
import re

import torch

import main as models
from . import agent, language as lang, safety

MAX_SENTENCES = 400
MIN_EMOTION = 0.7
VALENCE = {"happy": 1.0, "love": 0.8, "surprise": 0.3, "unclear": None, "fear": -0.6, "anger": -0.8, "sadness": -1.0}
THERAPIST = re.compile(r"^\s*(?:therapist|counsell?or|clinician|psychologist|doctor|dr\.?|companion|asha|t)\s*[:\-]\s*", re.I)
CLIENT = re.compile(r"^\s*(?:patient|client|person|user|p|c)\s*[:\-]\s*", re.I)


def split(text: str) -> list[dict]:
    """Split into sentences and keep who is speaking when the transcript is labelled."""
    out, speaker = [], "client"
    for line in (text or "").splitlines():
        for pattern, role in ((THERAPIST, "therapist"), (CLIENT, "client")):
            hit = pattern.match(line)
            if hit:
                speaker, line = role, line[hit.end():]
                break
        for part in re.split(r"(?<=[.!?।؟])\s+", line):
            if len(part.strip()) > 3:
                out.append({"text": part.strip(), "speaker": speaker})
    return out[:MAX_SENTENCES]


def _classify(texts, model, tokenizer, labels, device):
    results = []
    for start in range(0, len(texts), 16):
        batch = tokenizer(texts[start:start + 16], return_tensors="pt", truncation=True, max_length=128, padding=True).to(device)
        with torch.no_grad():
            probs = model(batch["input_ids"], batch["attention_mask"]).softmax(dim=1)
        conf, index = probs.max(dim=1)
        results += [(labels[i.item()], c.item()) for i, c in zip(index, conf)]
    return results


def analyse(text: str, device: str = "cpu") -> dict:
    segments = split(text)
    base = {"overall_risk_tier": "Low", "segments": [], "warnings": [], "talk_share": None}
    if not segments:
        return base
    ready = models.model_a is not None and models.model_b is not None
    if not ready:
        base["warnings"].append("The classifiers are not loaded. Only safety phrases were checked.")

    client = [s for s in segments if s["speaker"] == "client"]
    english = [s["text"] for s in client]
    foreign = [i for i, s in enumerate(client) if lang.detect(s["text"]) != "en"]
    untranslated = set()
    if foreign:
        translated = agent.translate([english[i] for i in foreign])
        if translated:
            for i, line in zip(foreign, translated):
                english[i] = line
            base["warnings"].append("Some lines were machine-translated to English before analysis.")
        else:
            untranslated = set(foreign)
            base["warnings"].append("Some lines are not in English and could not be translated. Only safety phrases were checked for them.")

    conditions = emotions = None
    if ready and client:
        models.model_a.to(device)
        models.model_b.to(device)
        conditions = _classify(english, models.model_a, models.tokenizer_a, models.MODEL_A_LABELS, device)
        emotions = _classify(english, models.model_b, models.tokenizer_b, models.MODEL_B_LABELS, device)

    levels, model_flag = [], False
    for i, seg in enumerate(client):
        risk = safety.highest(safety.assess(seg["text"])["level"], safety.assess(english[i])["level"])
        levels.append(risk)
        condition, confidence, emotion, emotion_confidence = "Not analysed", 0.0, "unclear", 0.0
        if conditions and i not in untranslated:
            condition, confidence = conditions[i]
            emotion, emotion_confidence = emotions[i]
            if condition == "Suicidal Ideation" and confidence >= 0.6:
                model_flag = True
            if emotion_confidence < MIN_EMOTION or risk != "none":
                emotion = "unclear"
        seg.update({
            "english": english[i] if english[i] != seg["text"] else "", "safety": risk,
            "condition": condition, "condition_confidence": confidence, "emotion": emotion,
            "emotion_confidence": emotion_confidence, "valence": VALENCE[emotion],
            "cognitive_distortion": models.detect_cognitive_distortions(english[i], condition),
        })
    for seg in segments:
        if seg["speaker"] == "therapist":
            seg.update({"english": "", "safety": "none", "condition": "Not analysed", "condition_confidence": 0.0, "emotion": "unclear",
                        "emotion_confidence": 0.0, "valence": None, "cognitive_distortion": []})

    if "active" in levels:
        base["overall_risk_tier"] = "High"
    elif "passive" in levels or model_flag:
        base["overall_risk_tier"] = "Medium"
    words = {"client": 0, "therapist": 0}
    for seg in segments:
        words[seg["speaker"]] += len(seg["text"].split())
    if words["therapist"]:
        base["talk_share"] = round(words["client"] / sum(words.values()), 2)
    return {**base, "segments": segments}
