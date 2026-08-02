import gradio as gr
from main import (
    load_models_sync, analyze_transcript, TranscriptRequest,
    model_a, model_b, tokenizer_a, tokenizer_b
)

# Load models at startup (CPU load, no GPU needed)
load_models_sync()

def run_inference(text: str):
    import asyncio
    req = TranscriptRequest(text=text)
    return asyncio.run(analyze_transcript(req))

with gr.Blocks() as demo:
    gr.Markdown("## MindLens Backend API")
    gr.Markdown("POST to `/api/analyze` for inference.")

@demo.app.post("/api/analyze")
async def analyze(request: TranscriptRequest):
    result = run_inference(request.text)
    return result

@demo.app.get("/health")
async def health():
    return {"status": "MindLens ML API is running"}

demo.launch(server_name="0.0.0.0", server_port=7860)