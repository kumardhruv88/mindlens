import gradio as gr
from main import app as mindlens_api

with gr.Blocks() as demo:
    gr.Markdown("## MindLens Backend API")
    gr.Markdown("POST to `/api/analyze` for inference.")
    gr.Markdown("*(Running natively on CPU to bypass ZeroGPU REST limitations)*")

# Mount our FastAPI ML routes onto Gradio's internal FastAPI app
demo.app.mount("/", mindlens_api)

# CRITICAL: This line keeps the process alive on HF Spaces
demo.launch(server_name="0.0.0.0", server_port=7860)