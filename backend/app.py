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

load_models_sync()

@spaces.GPU(duration=60)
def run_inference(text: str) -> str:
    import re
    sentences = [s.strip() for s in re.split(r'[.!?]', text) if len(s.strip()) > 3]
    if not sentences:
        return json.dumps({"overall_risk_tier": "Low", "segments": []})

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
    return json.dumps({"overall_risk_tier": overall_risk, "segments": results})

def run_inference_gradio(text: str):
    import json
    result_str = run_inference(text)
    return json.loads(result_str)

with gr.Blocks(
    theme=gr.themes.Base(
        primary_hue="violet",
        secondary_hue="slate",
        neutral_hue="slate",
    ),
    css="""
    .gradio-container { max-width: 900px !important; margin: auto; }
    .output-box { font-family: monospace; font-size: 12px; }
    footer { display: none !important; }
    """
) as demo:
    gr.Markdown("""
    # 🧠 MindLens AI — Mental Health Analysis API
    **Dual-model inference engine** | Model A: RoBERTa-base (8-class condition) | Model B: DistilBERT (6-class emotion)
    
    > Paste any therapy session transcript below and click **Analyze** to get 
    > real-time condition classification, emotion detection, and cognitive distortion flags.
    """)
    
    with gr.Row():
        with gr.Column(scale=2):
            text_input = gr.Textbox(
                label="📝 Session Transcript",
                placeholder="Paste transcript here... e.g. 'I feel completely hopeless. Nothing ever works out for me.'",
                lines=8,
                max_lines=20
            )
            with gr.Row():
                clear_btn = gr.ClearButton(text_input, value="🗑️ Clear")
                analyze_btn = gr.Button("🔍 Analyze Transcript", variant="primary", scale=2)
            
            gr.Examples(
                examples=[
                    ["I feel completely hopeless. Nothing ever works out for me. I should just give up on everything."],
                    ["My heart is racing and I can't breathe. Everyone is staring at me. I know they all hate me."],
                    ["I've been feeling sad lately but I'm trying to stay positive. Work has been stressful."],
                ],
                inputs=text_input,
                label="💡 Try an Example"
            )

        with gr.Column(scale=1):
            gr.Markdown("""
            ### 📊 Model Info
            **Model A — Condition**
            - Normal, Depression, Anxiety
            - Stress, Bipolar Disorder
            - Personality Disorder
            - Suicidal Ideation, Non-Suicidal Crisis
            
            **Model B — Emotion**
            - Happy, Sadness, Anger
            - Fear, Love, Surprise
            
            **Risk Tiers**
            - 🟢 Low — Normal baseline
            - 🟡 Medium — Mood disorder detected  
            - 🔴 High — Suicidal ideation detected
            """)

    with gr.Row():
        json_output = gr.JSON(
            label="📋 Full Analysis Output",
            show_indices=True
        )

    analyze_btn.click(
        fn=run_inference_gradio,
        inputs=text_input,
        outputs=json_output
    )

    gr.Markdown("""
    ---
    *MindLens AI | Built with RoBERTa + DistilBERT | 
    API endpoint: `POST /run/predict` with `{"data": ["your text"]}`*
    """)

demo.launch(server_name="0.0.0.0", server_port=7860)