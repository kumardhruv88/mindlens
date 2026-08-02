import gradio as gr
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from main import app as mindlens_api

# Create a root FastAPI app
app = FastAPI()

# Allow CORS for the root app as well
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount our existing FastAPI backend at the root "/"
# But to satisfy Hugging Face's Gradio requirement, we also create a dummy Gradio interface
with gr.Blocks() as demo:
    gr.Markdown("# MindLens API Backend")
    gr.Markdown("The FastAPI backend is actively running. Frontend requests are handled natively.")

# Mount Gradio at /gradio so it doesn't interfere with our /api routes
app = gr.mount_gradio_app(app, demo, path="/gradio")

# Mount our actual API endpoints
# Note: since mindlens_api has routes like /api/analyze, they will be accessible at /api/analyze
app.mount("/", mindlens_api)

if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.environ.get("PORT", 7860))
    uvicorn.run(app, host="0.0.0.0", port=port)
