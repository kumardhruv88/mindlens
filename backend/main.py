import os
import torch
import torch.nn as nn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import AutoModel, AutoTokenizer
import warnings
warnings.filterwarnings("ignore")

app = FastAPI(title="MindLens API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TranscriptRequest(BaseModel):
    text: str

# ---------------------------------------------------------
# ML Architecture & Globals
# ---------------------------------------------------------
class MindLensClassifier(nn.Module):
    def __init__(self, model_name, num_classes, dropout1=0.3, dropout2=0.2):
        super().__init__()
        self.backbone = AutoModel.from_pretrained(model_name)
        hidden_size   = self.backbone.config.hidden_size

        self.classifier = nn.Sequential(
            nn.Dropout(dropout1),
            nn.Linear(hidden_size, 512),
            nn.GELU(),
            nn.Dropout(dropout2),
            nn.Linear(512, num_classes)
        )

    def forward(self, input_ids, attention_mask):
        outputs = self.backbone(
            input_ids=input_ids,
            attention_mask=attention_mask
        )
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

# Global references to avoid reloading
model_a = None
tokenizer_a = None
model_b = None
tokenizer_b = None
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

@app.on_event("startup")
async def load_models():
    global model_a, tokenizer_a, model_b, tokenizer_b
    print(f"Loading models onto device: {device}")
    
    models_dir = os.path.join(os.path.dirname(__file__), "models")
    model_a_path = os.path.join(models_dir, "mindlens_model_a.pt")
    model_b_path = os.path.join(models_dir, "mindlens_model_b.pt")
    
    # Model A: RoBERTa Base (8 classes)
    try:
        print("Loading Tokenizer A (roberta-base)...")
        tokenizer_a = AutoTokenizer.from_pretrained("roberta-base")
        print("Loading Model A...")
        model_a = MindLensClassifier("roberta-base", 8)
        if os.path.exists(model_a_path):
            state_dict = torch.load(model_a_path, map_location=device, weights_only=True)
            new_state_dict = {k.replace('module.', '') if k.startswith('module.') else k: v for k, v in state_dict.items()}
            model_a.load_state_dict(new_state_dict)
        model_a.to(device)
        model_a.eval()
        print("Model A Loaded.")
    except Exception as e:
        print(f"Failed to load Model A: {e}")

    # Model B: DistilBERT Uncased (6 classes)
    try:
        print("Loading Tokenizer B (distilbert-base-uncased)...")
        tokenizer_b = AutoTokenizer.from_pretrained("distilbert-base-uncased")
        print("Loading Model B...")
        model_b = MindLensClassifier("distilbert-base-uncased", 6)
        if os.path.exists(model_b_path):
            state_dict = torch.load(model_b_path, map_location=device, weights_only=True)
            new_state_dict = {k.replace('module.', '') if k.startswith('module.') else k: v for k, v in state_dict.items()}
            model_b.load_state_dict(new_state_dict)
        model_b.to(device)
        model_b.eval()
        print("Model B Loaded.")
    except Exception as e:
        print(f"Failed to load Model B: {e}")

@app.get("/")
def read_root():
    return {"status": "MindLens ML API is running"}

def detect_cognitive_distortions(text: str, condition: str):
    text = text.lower()
    distortions = []
    
    # Lexicon patterns
    catastrophizing_words = ["always", "never", "ruined", "disaster", "terrible", "worst", "everyone hates", "no one"]
    mind_reading_words = ["they think", "he thinks", "she thinks", "they hate", "probably thinks"]
    should_statements = ["should", "must", "ought to", "have to"]
    
    if any(w in text for w in catastrophizing_words):
        distortions.append("Catastrophizing")
    if any(w in text for w in mind_reading_words):
        distortions.append("Mind Reading")
    if any(w in text for w in should_statements):
        distortions.append("Should Statements")
        
    return list(set(distortions))

@app.post("/api/analyze")
async def analyze_transcript(request: TranscriptRequest):
    text = request.text
    # Split text into segments by punctuation (naive sentence splitting)
    import re
    sentences = [s.strip() for s in re.split(r'[.!?]', text) if len(s.strip()) > 3]
    
    if not sentences:
        return {"overall_risk_tier": "Low", "segments": []}
    
    results = []
    has_high_risk = False
    has_med_risk = False
    
    for s in sentences:
        seg_text = s + "."
        
        # Default mock in case models fail to load
        condition = "Normal"
        cond_conf = 0.0
        emotion = "neutral"
        emo_conf = 0.0
        
        # Run Model A
        if model_a and tokenizer_a:
            with torch.no_grad():
                enc_a = tokenizer_a(seg_text, return_tensors='pt', truncation=True, max_length=128, padding='max_length').to(device)
                logits_a = model_a(enc_a['input_ids'], enc_a['attention_mask'])
                probs_a = torch.nn.functional.softmax(logits_a, dim=1)[0]
                conf_a, pred_a = torch.max(probs_a, dim=0)
                condition = MODEL_A_LABELS[pred_a.item()]
                cond_conf = conf_a.item()
                
        # Run Model B
        if model_b and tokenizer_b:
            with torch.no_grad():
                enc_b = tokenizer_b(seg_text, return_tensors='pt', truncation=True, max_length=128, padding='max_length').to(device)
                logits_b = model_b(enc_b['input_ids'], enc_b['attention_mask'])
                probs_b = torch.nn.functional.softmax(logits_b, dim=1)[0]
                conf_b, pred_b = torch.max(probs_b, dim=0)
                emotion = MODEL_B_LABELS[pred_b.item()]
                emo_conf = conf_b.item()
                
        # Determine Distortions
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
            
    # Compute overall risk tier
    if has_high_risk:
        overall_risk = "High"
    elif has_med_risk:
        overall_risk = "Medium"
    else:
        overall_risk = "Low"
        
    return {
        "overall_risk_tier": overall_risk,
        "segments": results
    }
