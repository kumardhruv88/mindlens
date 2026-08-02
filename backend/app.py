import gradio as gr
import spaces
import torch
import json
from main import (
    load_models_sync, detect_cognitive_distortions,
    TranscriptRequest, MindLensClassifier,
    MODEL_A_LABELS, MODEL_B_LABELS, device
)
import main as _main
from fastapi import Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

load_models_sync()

@spaces.GPU(duration=60)
def run_inference(text: str):
    import re
    sentences = [s.strip() for s in re.split(r'[.!?]', text) if len(s.strip()) > 3]
    if not sentences:
        return {"overall_risk_tier": "Low", "segments": []}

    results = []
    has_high_risk = False
    has_med_risk = False

    for s in sentences:
        seg_text = s + "."
        condition = "Normal"
        cond_conf = 0.0
        emotion = "neutral"
        emo_conf = 0.0

        if _main.model_a and _main.tokenizer_a:
            with torch.no_grad():
                enc_a = _main.tokenizer_a(seg_text, return_tensors='pt', truncation=True, max_length=128, padding='max_length').to(device)
                logits_a = _main.model_a(enc_a['input_ids'], enc_a['attention_mask'])
                probs_a = torch.nn.functional.softmax(logits_a, dim=1)[0]
                conf_a, pred_a = torch.max(probs_a, dim=0)
                condition = MODEL_A_LABELS[pred_a.item()]
                cond_conf = conf_a.item()

        if _main.model_b and _main.tokenizer_b:
            with torch.no_grad():
                enc_b = _main.tokenizer_b(seg_text, return_tensors='pt', truncation=True, max_length=128, padding='max_length').to(device)
                logits_b = _main.model_b(enc_b['input_ids'], enc_b['attention_mask'])
                probs_b = torch.nn.functional.softmax(logits_b, dim=1)[0]
                conf_b, pred_b = torch.max(probs_b, dim=0)
                emotion = MODEL_B_LABELS[pred_b.item()]
                emo_conf = conf_b.item()

        distortions = detect_cognitive_distortions(seg_text, condition)
        results.append({
            "text": seg_text,
            "condition": condition,
            "condition_confidence": cond_conf,
            "emotion": emotion,
            "emotion_confidence": emo_conf,
            "cognitive_distortion": distortions
        })

        if condition == "Suicidal Ideation":
            has_high_risk = True
        elif condition in ["Depression", "Bipolar Disorder", "Non-Suicidal Crisis", "Personality Disorder"]:
            has_med_risk = True

    overall_risk = "High" if has_high_risk else "Medium" if has_med_risk else "Low"
    return {"overall_risk_tier": overall_risk, "segments": results}

# Gradio interface that wraps the GPU function
with gr.Blocks() as demo:
    gr.Markdown("## MindLens Backend API")
    gr.Markdown("POST to `/api/analyze` for inference.")
    # Hidden Gradio fn so ZeroGPU registers the GPU function properly
    txt = gr.Textbox(visible=False)
    out = gr.JSON(visible=False)
    btn = gr.Button(visible=False)
    btn.click(fn=run_inference, inputs=txt, outputs=out)

demo.app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@demo.app.post("/api/analyze")
async def analyze(request: Request):
    body = await request.json()
    text = body.get("text", "")
    result = run_inference(text)
    return JSONResponse(content=result)

@demo.app.get("/health")
async def health():
    return {"status": "MindLens ML API is running"}

demo.launch(server_name="0.0.0.0", server_port=7860)