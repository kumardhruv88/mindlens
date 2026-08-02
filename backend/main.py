import os
import re
import torch
import torch.nn as nn
from fastapi import FastAPI
from pydantic import BaseModel
from transformers import AutoModel, AutoTokenizer
import warnings
warnings.filterwarnings("ignore")

app = FastAPI(title="MindLens API")

class TranscriptRequest(BaseModel):
    text: str

class MindLensClassifier(nn.Module):
    def __init__(self, model_name, num_classes, dropout1=0.3, dropout2=0.2):
        super().__init__()
        self.backbone = AutoModel.from_pretrained(model_name)
        hidden_size = self.backbone.config.hidden_size
        self.classifier = nn.Sequential(
            nn.Dropout(dropout1),
            nn.Linear(hidden_size, 512),
            nn.GELU(),
            nn.Dropout(dropout2),
            nn.Linear(512, num_classes)
        )

    def forward(self, input_ids, attention_mask):
        outputs = self.backbone(input_ids=input_ids, attention_mask=attention_mask)
        if hasattr(outputs, 'pooler_output') and outputs.pooler_output is not None:
            pooled = outputs.pooler_output
        else:
            pooled = outputs.last_hidden_state[:, 0]
        return self.classifier(pooled)

MODEL_A_LABELS = {
    0: 'Normal', 1: 'Depression', 2: 'Anxiety', 3: 'Stress',
    4: 'Bipolar Disorder', 5: 'Personality Disorder',
    6: 'Suicidal Ideation', 7: 'Non-Suicidal Crisis'
}
MODEL_B_LABELS = {
    0: 'happy', 1: 'sadness', 2: 'anger',
    3: 'fear', 4: 'love', 5: 'surprise'
}

model_a = None
tokenizer_a = None
model_b = None
tokenizer_b = None
device = torch.device('cpu')

def load_models_sync():
    global model_a, tokenizer_a, model_b, tokenizer_b
    print(f"Loading models onto device: {device}")
    # Models are at the Space root (same directory as this file)
    models_dir = os.path.dirname(os.path.abspath(__file__))
    model_a_path = os.path.join(models_dir, "mindlens_model_a.pt")
    model_b_path = os.path.join(models_dir, "mindlens_model_b.pt")
    print(f"Looking for Model A at: {model_a_path} — exists: {os.path.exists(model_a_path)}")
    print(f"Looking for Model B at: {model_b_path} — exists: {os.path.exists(model_b_path)}")

    try:
        print("Loading Tokenizer A...")
        tokenizer_a = AutoTokenizer.from_pretrained("roberta-base")
        model_a = MindLensClassifier("roberta-base", 8)
        if os.path.exists(model_a_path):
            sd = torch.load(model_a_path, map_location=device, weights_only=True)
            model_a.load_state_dict({k.replace('module.','') if k.startswith('module.') else k: v for k,v in sd.items()})
        model_a.to(device)
        model_a.eval()
        print("Model A Loaded.")
    except Exception as e:
        print(f"Failed to load Model A: {e}")

    try:
        print("Loading Tokenizer B...")
        tokenizer_b = AutoTokenizer.from_pretrained("distilbert-base-uncased")
        model_b = MindLensClassifier("distilbert-base-uncased", 6)
        if os.path.exists(model_b_path):
            sd = torch.load(model_b_path, map_location=device, weights_only=True)
            model_b.load_state_dict({k.replace('module.','') if k.startswith('module.') else k: v for k,v in sd.items()})
        model_b.to(device)
        model_b.eval()
        print("Model B Loaded.")
    except Exception as e:
        print(f"Failed to load Model B: {e}")

def detect_cognitive_distortions(text: str, condition: str):
    text = text.lower()
    distortions = []
    if any(w in text for w in ["always", "never", "ruined", "disaster", "terrible", "worst", "everyone hates", "no one"]):
        distortions.append("Catastrophizing")
    if any(w in text for w in ["they think", "he thinks", "she thinks", "they hate", "probably thinks"]):
        distortions.append("Mind Reading")
    if any(w in text for w in ["should", "must", "ought to", "have to"]):
        distortions.append("Should Statements")
    return list(set(distortions))