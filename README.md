# MindLens — Clinical NLP for Mental Health Session Analysis

<div align="center">

![MindLens](https://img.shields.io/badge/MindLens-Clinical_NLP-818cf8?style=for-the-badge&logo=huggingface)
![Python](https://img.shields.io/badge/Python-3.12-3776ab?style=for-the-badge&logo=python)
![PyTorch](https://img.shields.io/badge/PyTorch-2.x-ee4c2c?style=for-the-badge&logo=pytorch)
![HuggingFace](https://img.shields.io/badge/HuggingFace-ZeroGPU-ffd21e?style=for-the-badge&logo=huggingface)
![Vercel](https://img.shields.io/badge/Frontend-Vercel-000?style=for-the-badge&logo=vercel)

**A dual-model transformer system for real-time mental health condition detection, emotion tracking, and cognitive distortion analysis in therapy session transcripts.**

[🤗 Live Backend Space](https://huggingface.co/spaces/aryan012234/mindlens-backend) · [🌐 Live Frontend](https://mindlens-omega.vercel.app) · [📓 Training Notebook](notebooks/mindlens-clinical-nlp-training.ipynb)

</div>

---

## Overview

MindLens runs two fine-tuned transformer models in parallel on per-sentence segments of a therapy transcript:

| Model | Backbone | Task | Classes | Params |
|-------|----------|------|---------|--------|
| **Model A** | RoBERTa-base | Mental health condition classifier | 8 | 125M |
| **Model B** | DistilBERT-base-uncased | Session emotion tracker | 6 | 66M |

Results are aggregated into an overall **risk tier** (Low / Medium / High), a session **Emotion Arc**, **Cognitive Distortion** flags, and longitudinal tracking across sessions.

---

## Architecture

```
  Input Transcript
        │
        ▼
  ┌─────────────────────────────────────────────────────┐
  │  Sentence Segmentation  (split on . ! ?)            │
  └────────────────────────┬────────────────────────────┘
                           │
              ┌────────────┴────────────┐
              ▼                         ▼
   ┌──────────────────┐      ┌──────────────────────┐
   │  MODEL A         │      │  MODEL B             │
   │  RoBERTa-base    │      │  DistilBERT-uncased  │
   │  125M params     │      │  66M params          │
   │                  │      │                      │
   │  Tokenizer →     │      │  Tokenizer →         │
   │  [CLS]+tokens    │      │  [CLS]+tokens        │
   │  pooler_output   │      │  last_hidden[:,0]    │
   │  768-dim         │      │  768-dim             │
   │                  │      │                      │
   │  Classification  │      │  Classification      │
   │  Head (8-class)  │      │  Head (6-class)      │
   └────────┬─────────┘      └──────────┬───────────┘
            │                           │
            └─────────────┬─────────────┘
                          ▼
             ┌────────────────────────┐
             │  Cognitive Distortion  │
             │  Lexicon Matcher       │
             │  (rule-based CBT)      │
             └────────────┬───────────┘
                          ▼
             ┌────────────────────────┐
             │  Risk Tier Aggregator  │
             │  Low / Medium / High   │
             └────────────────────────┘
```

### Classification Head (shared architecture for both models)

```python
nn.Sequential(
    nn.Dropout(0.3),
    nn.Linear(768, 512),
    nn.GELU(),
    nn.Dropout(0.2),
    nn.Linear(512, num_classes)  # 8 for Model A, 6 for Model B
)
```

- **Pooling — Model A (RoBERTa):** `outputs.pooler_output` (768-dim)
- **Pooling — Model B (DistilBERT):** `outputs.last_hidden_state[:, 0]` (768-dim, no pooler)

---

## Model Output Labels

### Model A — Condition Classifier (8 classes)

| ID | Label | Risk Level |
|----|-------|-----------|
| 0 | Normal | Low |
| 1 | Depression | Medium |
| 2 | Anxiety | Medium |
| 3 | Stress | Medium |
| 4 | Bipolar Disorder | Medium |
| 5 | Personality Disorder | Medium |
| 6 | **Suicidal Ideation** | **High** |
| 7 | Non-Suicidal Crisis | Medium |

### Model B — Emotion Tracker (6 classes)

| ID | Label | Valence |
|----|-------|---------|
| 0 | Happy | +1.0 |
| 1 | Sadness | -1.0 |
| 2 | Anger | -0.8 |
| 3 | Fear | -0.5 |
| 4 | Love | +0.8 |
| 5 | Surprise | +0.5 |

---

## Training Datasets

All 4 datasets are sourced from Kaggle. Total merged corpus: **~334K samples (203.8 MB raw)**.

### Model A — Condition Classifier corpus

| Dataset | Source | Rows | Label Column | Mapping |
|---------|--------|------|-------------|---------|
| [Sentiment Analysis for Mental Health](https://www.kaggle.com/datasets/suchintikasarkar/sentiment-analysis-for-mental-health) | Suchintika Sarkar | ~53,000 | `status` | 7 condition classes |
| [Mental Health Corpus](https://www.kaggle.com/datasets/reihanenamdari/mental-health-corpus) | Reihanenamdari | ~27,000 | `label` | 0=Normal, 1=Depression |
| [Suicide Watch](https://www.kaggle.com/datasets/nikhileswarkomati/suicide-watch) | Nikhileswar Komati | ~232,000 → **capped 80K** | `class` | suicide→6, non-suicide→7 |

> **Why cap Suicide Watch at 80K?** The original 232K samples would cause the merged corpus to be dominated by crisis language, making the model overfit on suicide-related vocabulary at the expense of other conditions.

### Model B — Emotion Tracker corpus

| Dataset | Source | Rows | Label Column | Classes |
|---------|--------|------|-------------|---------|
| [Emotions in Text](https://www.kaggle.com/datasets/ishantjuyal/emotions-in-text) | Ishantjuyal | ~21,000 | `Emotion` | happy, sadness, anger, fear, love, surprise |

---

## Training Configuration

```python
CONFIG = {
    'MAX_SEQ_LEN':    128,      # covers ~88% of samples without truncation
    'BATCH_SIZE':     32,
    'VAL_SIZE':       0.10,
    'TEST_SIZE':      0.10,
    'RANDOM_SEED':    42,
    'MODEL_A_NAME':   'roberta-base',
    'MODEL_B_NAME':   'distilbert-base-uncased',
    'NUM_CLASSES_A':  8,
    'NUM_CLASSES_B':  6,
}
```

| Hyperparameter | Value |
|---------------|-------|
| Optimizer | AdamW (`lr=2e-5`, `weight_decay=0.01`) |
| Scheduler | Linear warmup (6% of steps) + linear decay |
| Loss | CrossEntropyLoss with balanced class weights |
| Gradient clipping | `max_norm=1.0` |
| Train/Val/Test split | 80% / 10% / 10% (stratified) |
| Early stopping | patience=2 |
| Model A epochs | 3 |
| Model B epochs | 4 |
| GPU | Dual NVIDIA T4 (Kaggle) via `DataParallel` |

### Why class weights?

Model A has a 56× imbalance between the most common class (Normal) and the rarest (Personality Disorder). Balanced class weights force the model to penalise minority-class errors proportionally:

```python
from sklearn.utils.class_weight import compute_class_weight
weights = compute_class_weight('balanced', classes=np.arange(n_classes), y=y_train)
criterion = nn.CrossEntropyLoss(weight=torch.tensor(weights).to(device))
```

---

## Training Results

| Model | Backbone | Val Accuracy | Epochs | Samples |
|-------|----------|-------------|--------|---------|
| Model A | RoBERTa-base | ~87% | 3 | ~127K train |
| Model B | DistilBERT | ~91% | 4 | ~17K train |

Training curves are available in [`notebooks/mindlens_training_curves.png`](notebooks/mindlens_training_curves.png).

---

## Cognitive Distortion Lexicon

Beyond the neural models, a rule-based CBT lexicon flags three distortion patterns per utterance:

| Distortion | Trigger Words |
|-----------|---------------|
| **Catastrophizing** | always, never, ruined, disaster, terrible, worst, everyone hates, no one |
| **Mind Reading** | they think, he thinks, she thinks, they hate, probably thinks |
| **Should Statements** | should, must, ought to, have to |

---

## Project Structure

```
mindlens/
├── backend/
│   ├── app.py              # Gradio app — ZeroGPU inference endpoints
│   ├── main.py             # Model architecture, loading, and inference logic
│   └── requirements.txt
│
├── frontend/
│   └── src/
│       ├── App.jsx                          # Router, sidebar
│       ├── index.css                        # Design tokens, typography
│       └── components/
│           ├── Dashboard.jsx               # Live aggregate analytics
│           ├── TranscriptAnalyzer.jsx      # Main analysis UI
│           ├── PatientsView.jsx            # Longitudinal tracker
│           ├── AboutPage.jsx               # Project documentation
│           └── SettingsPage.jsx            # User preferences
│
└── notebooks/
    ├── mindlens-clinical-nlp-training.ipynb   # Full training pipeline
    ├── mindlens_eda.png                        # EDA dashboard
    ├── mindlens_merged_corpus.png              # Corpus distribution
    └── mindlens_training_curves.png            # Loss/accuracy curves
```

---

## API

The backend exposes a Gradio API endpoint callable via `@gradio/client`:

```javascript
import { Client } from "@gradio/client";

const client = await Client.connect("aryan012234/mindlens-backend");
const result = await client.predict("/run_inference_gradio", [transcriptText]);
const data = JSON.parse(result.data[0]);
// data.overall_risk_tier → "Low" | "Medium" | "High"
// data.segments[] → per-sentence condition, emotion, confidence, distortions
```

### Response Schema

```json
{
  "overall_risk_tier": "Medium",
  "segments": [
    {
      "text": "I feel hopeless every day.",
      "condition": "Depression",
      "condition_confidence": 0.87,
      "emotion": "sadness",
      "emotion_confidence": 0.94,
      "cognitive_distortion": ["Catastrophizing"]
    }
  ]
}
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| ML Models | PyTorch 2.x, HuggingFace Transformers |
| Backbones | RoBERTa-base, DistilBERT-base-uncased |
| Backend | Gradio 4.x, HuggingFace ZeroGPU |
| Frontend | React 18, Vite, Recharts |
| API Client | @gradio/client |
| Deployment | Vercel (frontend), HuggingFace Spaces (backend) |
| Training | Kaggle Notebooks, scikit-learn, pandas |

---

## Local Development

### Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Add a `.env` file in `frontend/`:
```
VITE_HF_TOKEN=hf_your_read_token_here
```

---

## License

MIT — see [LICENSE](LICENSE) for details.

---

<div align="center">
Built by <a href="https://github.com/kumardhruv88">Dhruv Kumar</a> · Trained on Kaggle · Deployed on HuggingFace + Vercel
</div>
