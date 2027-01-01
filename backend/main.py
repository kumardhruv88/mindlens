import os
import re
import torch
import torch.nn as nn
from transformers import AutoModel, AutoTokenizer
import warnings
warnings.filterwarnings("ignore")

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

def find_checkpoint(name):
    """Checkpoints sit beside this file on the Space and in models/ locally."""
    here = os.path.dirname(os.path.abspath(__file__))
    for path in (os.path.join(here, name), os.path.join(here, "models", name)):
        if os.path.exists(path):
            return path
    return os.path.join(here, name)

def load_models_sync():
    global model_a, tokenizer_a, model_b, tokenizer_b
    print(f"Loading models onto device: {device}")
    model_a_path = find_checkpoint("mindlens_model_a.pt")
    model_b_path = find_checkpoint("mindlens_model_b.pt")
    print(f"Looking for Model A at: {model_a_path} — exists: {os.path.exists(model_a_path)}")
    print(f"Looking for Model B at: {model_b_path} — exists: {os.path.exists(model_b_path)}")

    try:
        print("Loading Tokenizer A...")
        tokenizer_a = AutoTokenizer.from_pretrained("roberta-base")
        model_a = MindLensClassifier("roberta-base", 8)
        # A missing checkpoint must fail: an untrained head returns random conditions.
        sd = torch.load(model_a_path, map_location=device, weights_only=True)
        model_a.load_state_dict({k.replace('module.','') if k.startswith('module.') else k: v for k,v in sd.items()})
        model_a.to(device)
        model_a.eval()
        print("Model A Loaded.")
    except Exception as e:
        model_a = None
        print(f"Failed to load Model A: {e}")

    try:
        print("Loading Tokenizer B...")
        tokenizer_b = AutoTokenizer.from_pretrained("distilbert-base-uncased")
        model_b = MindLensClassifier("distilbert-base-uncased", 6)
        # A missing checkpoint must fail: an untrained head returns random conditions.
        sd = torch.load(model_b_path, map_location=device, weights_only=True)
        model_b.load_state_dict({k.replace('module.','') if k.startswith('module.') else k: v for k,v in sd.items()})
        model_b.to(device)
        model_b.eval()
        print("Model B Loaded.")
    except Exception as e:
        model_b = None
        print(f"Failed to load Model B: {e}")

DISTORTIONS = {
    "Catastrophizing": r"\b(ruined|disaster|terrible|worst|unbearable|can't ever|going to lose everything|never going to)\b",
    "All-or-nothing": r"\b(always|never|completely|totally|everyone|no one|nobody|nothing ever)\b",
    "Mind reading": r"\b((they|he|she|everyone|people) (probably |must |all )?(thinks?|hates?)|knows? (they|he|she) (thinks?|hates?))\b",
    "Should statements": r"\bI (should|must|ought to)\b",
    "Labelling": r"\b(I am|I'm) (such )?(a |an )?(failure|loser|idiot|stupid|worthless|useless|incompetent)\b",
    "Self-blame": r"\b(all my fault|my fault|because of me|I ruin)\b",
}

def detect_cognitive_distortions(text: str, condition: str = ""):
    """Keyword prompts for a clinician to consider, not a finding."""
    text = text.replace("\u2019", "'")
    return [name for name, pattern in DISTORTIONS.items() if re.search(pattern, text, re.I)]
