import gradio as gr
from main import app as mindlens_api

with gr.Blocks() as demo:
    gr.Markdown("## MindLens Backend API")
    gr.Markdown("POST to /api/analyze for inference.")

# demo.app is Gradio's internal FastAPI instance
# Mount our ML API onto it — single server, no port conflict
demo.app.mount("/", mindlens_api)

# HF Spaces detects this and serves it on port 7860
app = demo.app
