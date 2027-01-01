"""Gradio app. Serves the web client through named API endpoints that take and return JSON strings."""
import html
import json
import os

# ZeroGPU patches torch, so this import has to come first.
try:
    import spaces
except ImportError:  # local run without ZeroGPU
    spaces = None

import gradio as gr

import main as models
from companion import agent, llm, space_llm, speech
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
    """Text to speech. Payload: text, language, pace."""
    data = json.loads(payload)
    return json.dumps(speech.speak(data.get("text", ""), data.get("language", "en"), data.get("pace", 0.95)))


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
    for endpoint in (run_inference_gradio, chat, transcribe, speak, summarise, status):
        gr.api(endpoint, api_name=endpoint.__name__)

if __name__ == "__main__":
    demo.queue(default_concurrency_limit=4).launch(server_name="0.0.0.0", server_port=7860)
