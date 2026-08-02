import gradio as gr
import spaces
import torch
import json
import re
from main import (
    load_models_sync, detect_cognitive_distortions,
    MODEL_A_LABELS, MODEL_B_LABELS
)
import main as _main

# Models load to CPU at startup (no GPU available during init on ZeroGPU)
load_models_sync()
print(f"Startup: model_a={'loaded' if _main.model_a is not None else 'FAILED'}")
print(f"Startup: model_b={'loaded' if _main.model_b is not None else 'FAILED'}")


def _do_inference(text: str, infer_device: str) -> dict:
    """
    Core inference. Called from @spaces.GPU functions with infer_device='cuda'.
    Models are moved to infer_device before running so device matches tensors.
    """
    if _main.model_a is not None:
        _main.model_a.to(infer_device)
    if _main.model_b is not None:
        _main.model_b.to(infer_device)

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

        if _main.model_a is not None and _main.tokenizer_a is not None:
            with torch.no_grad():
                enc_a = _main.tokenizer_a(
                    seg_text, return_tensors='pt', truncation=True,
                    max_length=128, padding='max_length'
                ).to(infer_device)
                logits_a = _main.model_a(enc_a['input_ids'], enc_a['attention_mask'])
                probs_a = torch.nn.functional.softmax(logits_a, dim=1)[0]
                conf_a, pred_a = torch.max(probs_a, dim=0)
                condition = MODEL_A_LABELS[pred_a.item()]
                cond_conf = conf_a.item()

        if _main.model_b is not None and _main.tokenizer_b is not None:
            with torch.no_grad():
                enc_b = _main.tokenizer_b(
                    seg_text, return_tensors='pt', truncation=True,
                    max_length=128, padding='max_length'
                ).to(infer_device)
                logits_b = _main.model_b(enc_b['input_ids'], enc_b['attention_mask'])
                probs_b = torch.nn.functional.softmax(logits_b, dim=1)[0]
                conf_b, pred_b = torch.max(probs_b, dim=0)
                emotion = MODEL_B_LABELS[pred_b.item()]
                emo_conf = conf_b.item()

        distortions = detect_cognitive_distortions(seg_text, condition)
        results.append({
            "text": seg_text,
            "condition": condition,
            "condition_confidence": float(cond_conf),
            "emotion": emotion,
            "emotion_confidence": float(emo_conf),
            "cognitive_distortion": distortions
        })

        if condition == "Suicidal Ideation":
            has_high_risk = True
        elif condition in ["Depression", "Bipolar Disorder", "Non-Suicidal Crisis", "Personality Disorder"]:
            has_med_risk = True

    overall_risk = "High" if has_high_risk else "Medium" if has_med_risk else "Low"
    return {"overall_risk_tier": overall_risk, "segments": results}


def _render_html(data: dict) -> str:
    risk = data["overall_risk_tier"]
    risk_colors = {"High": "#ef4444", "Medium": "#f59e0b", "Low": "#22c55e"}
    risk_color = risk_colors.get(risk, "#6b7280")

    segments_html = ""
    for seg in data["segments"]:
        conf_pct = f"{seg['condition_confidence'] * 100:.1f}%"
        emo_pct = f"{seg['emotion_confidence'] * 100:.1f}%"
        distortions_list = seg.get("cognitive_distortion", [])
        distortions = ", ".join(distortions_list) if distortions_list else "None detected"
        distortion_bg = "rgba(239,68,68,0.15)" if distortions_list else "rgba(107,114,128,0.15)"
        distortion_color = "#f87171" if distortions_list else "#9ca3af"
        cond_border = (
            f"border-left:3px solid {risk_color};"
            if seg["condition"] != "Normal"
            else "border-left:3px solid #313244;"
        )

        segments_html += f"""
        <div style="background:#1e1e2e;{cond_border}border-radius:6px;
                    padding:14px 16px;margin-bottom:10px;">
            <p style="color:#cdd6f4;font-size:13.5px;margin:0 0 10px 0;
                      line-height:1.6;font-style:italic;">
                &ldquo;{seg['text']}&rdquo;
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <span style="background:rgba(203,166,247,0.15);color:#cba6f7;
                             padding:3px 12px;border-radius:20px;font-size:11.5px;
                             font-weight:500;border:1px solid rgba(203,166,247,0.3);">
                    Condition: {seg['condition']} &nbsp;&middot;&nbsp; {conf_pct}
                </span>
                <span style="background:rgba(137,220,235,0.15);color:#89dceb;
                             padding:3px 12px;border-radius:20px;font-size:11.5px;
                             font-weight:500;border:1px solid rgba(137,220,235,0.3);">
                    Emotion: {seg['emotion']} &nbsp;&middot;&nbsp; {emo_pct}
                </span>
                <span style="background:{distortion_bg};color:{distortion_color};
                             padding:3px 12px;border-radius:20px;font-size:11.5px;
                             font-weight:500;border:1px solid {distortion_color}33;">
                    Distortions: {distortions}
                </span>
            </div>
        </div>
        """

    n = len(data["segments"])
    return f"""
    <div style="font-family:system-ui,-apple-system,sans-serif;padding:4px 0;">
        <div style="background:#1e1e2e;border:2px solid {risk_color};
                    border-radius:10px;padding:18px;margin-bottom:20px;text-align:center;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;
                        color:#6b7280;margin-bottom:6px;">Overall Risk Assessment</div>
            <div style="color:{risk_color};font-size:26px;font-weight:700;
                        letter-spacing:0.02em;">{risk}</div>
            <div style="color:#6b7280;font-size:12px;margin-top:6px;">
                {n} segment{'s' if n != 1 else ''} analyzed
            </div>
        </div>
        <div style="color:#9ca3af;font-size:12px;text-transform:uppercase;
                    letter-spacing:0.08em;margin-bottom:10px;font-weight:600;">
            Segment Breakdown
        </div>
        {segments_html}
    </div>
    """


# ── GPU endpoint for @gradio/client (frontend) — returns JSON string ──
@spaces.GPU(duration=60)
def run_inference_gradio(text: str) -> str:
    data = _do_inference(text, "cuda")
    return json.dumps(data)


# ── GPU endpoint for Gradio UI display — returns formatted HTML ──
@spaces.GPU(duration=60)
def run_inference_html(text: str) -> str:
    data = _do_inference(text, "cuda")
    return _render_html(data)


# ── Gradio UI ──
with gr.Blocks(
    theme=gr.themes.Base(
        primary_hue="violet",
        secondary_hue="slate",
        neutral_hue="slate",
    ),
    css="""
    .gradio-container { max-width: 920px !important; margin: auto; }
    footer { display: none !important; }
    """
) as demo:
    gr.Markdown("""
    # MindLens — Mental Health Analysis API
    Dual-model inference engine &nbsp;|&nbsp; Model A: RoBERTa-base (8-class condition) &nbsp;|&nbsp; Model B: DistilBERT (6-class emotion)
    """)

    with gr.Row():
        with gr.Column(scale=2):
            text_input = gr.Textbox(
                label="Session Transcript",
                placeholder="Paste a therapy session transcript here...",
                lines=8,
                max_lines=20
            )
            with gr.Row():
                clear_btn = gr.ClearButton(text_input, value="Clear")
                analyze_btn = gr.Button("Analyze Transcript", variant="primary", scale=2)

            gr.Examples(
                examples=[
                    ["I feel completely hopeless. Nothing ever works out for me. I should just give up on everything."],
                    ["My heart is racing and I can't breathe. Everyone is staring at me. I know they all hate me."],
                    ["I've been feeling sad lately but I'm trying to stay positive. Work has been stressful."],
                ],
                inputs=text_input,
                label="Try an Example"
            )

        with gr.Column(scale=1):
            gr.Markdown("""
            ### Model Info
            **Model A — Condition**
            - Normal, Depression, Anxiety
            - Stress, Bipolar Disorder
            - Personality Disorder
            - Suicidal Ideation, Non-Suicidal Crisis

            **Model B — Emotion**
            - Happy, Sadness, Anger
            - Fear, Love, Surprise

            **Risk Tiers**
            - Low — Normal baseline
            - Medium — Mood disorder detected
            - High — Suicidal ideation detected
            """)

    with gr.Row():
        html_output = gr.HTML(label="Analysis Results")

    analyze_btn.click(
        fn=run_inference_html,
        inputs=text_input,
        outputs=html_output
    )

    # Hidden components register run_inference_gradio as a named Gradio API
    # endpoint so @gradio/client on the Vercel frontend can call it
    _api_input = gr.Textbox(visible=False, elem_id="api_in")
    _api_output = gr.Textbox(visible=False, elem_id="api_out")
    _api_input.submit(
        fn=run_inference_gradio,
        inputs=_api_input,
        outputs=_api_output,
        api_name="run_inference_gradio"
    )

    gr.Markdown("""
    ---
    *MindLens AI — ZeroGPU mode | API: `/run_inference_gradio`*
    """)

demo.launch(server_name="0.0.0.0", server_port=7860)