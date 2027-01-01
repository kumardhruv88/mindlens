# MindLens

An AI wellbeing companion you can talk to in your own language, with a workspace for clinicians.

Asha listens, works out which language you are speaking, and answers aloud. Asha can open breathing, grounding and thought exercises during a talk, and prepares a draft note for a clinician to check.

> MindLens is not a medical device and not a therapist. It has not been clinically tested. In India call Tele MANAS on 14416, or 112 in an emergency.

[Live site](https://mindlens-omega.vercel.app) | [Backend Space](https://huggingface.co/spaces/aryan012234/mindlens-backend) | [Features and roadmap](docs/FEATURES.md)

## How a turn works

```
voice ─► Whisper: language + text ─┐
typed text ────────────────────────┴─► safety rules ─► crisis? ─► fixed wording + helpline
                                            │ no
                                            ▼
                       language model: reply, risk, mood, one action, memory
                                            │
                         safety rules again on the English translation
                                            ▼
                        reply on screen ─► a tone for each sentence
                                            ▼
                     Maya 2 voice ─► (GPU limit reached) Kokoro or device voice
```

The two models trained for this project (RoBERTa for condition patterns, DistilBERT for emotion) analyse transcripts for clinicians. They are not used for safety, because they miss plain crisis statements.

## Run it locally

Backend (Python 3.12). Put `mindlens_model_a.pt` and `mindlens_model_b.pt` in `backend/models/`.

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Set at least one language model first. `backend/.env.example` lists every variable; export them in your shell. The fully private option is [Ollama](https://ollama.com):

```bash
ollama pull qwen3:8b
export LOCAL_LLM_URL=http://localhost:11434/v1 MINDLENS_PRIVATE=1
```

The built-in model runs only on a ZeroGPU Space. Locally, without a language model, the app still runs, but Asha can only say that she cannot answer. Speech models (about 1 GB) download on first start.

Frontend:

```bash
cd frontend
npm install
echo VITE_BACKEND=http://localhost:7860 > .env
npm run dev
```

Never put a token in a `VITE_` variable. Vite publishes those values in the site's JavaScript.

Tests: `cd backend && python -m pytest tests`

## Deploy

1. In the Space settings, add `GROQ_API_KEY` or `GEMINI_API_KEY` as a secret. Without one, or when its limit is reached, the Space answers with its built-in model (Gemma 4 E4B), which takes about 10 seconds a turn and uses the visitor's daily GPU quota.
2. Upload `app.py`, `main.py`, `requirements.txt`, and the `companion/` and `vendor/` folders to the Space. The model files there stay as they are.
3. Push to GitHub, and Vercel builds `frontend/`. Deploy the Space first, because the new site needs its new endpoints.

## API

Named Gradio endpoints. Each takes and returns a JSON string, except the first, which takes plain text.

| Endpoint | Purpose |
|---|---|
| `/run_inference_gradio` | Analyse a transcript |
| `/chat` | One conversation turn |
| `/transcribe` | Speech to text with language detection |
| `/perform` | Expressive speech in 12 languages, streamed one sentence at a time |
| `/speak` | Simpler speech on the CPU, with no daily limit |
| `/summarise` | Draft clinician note |
| `/status` | What this deployment can do |

## Privacy

Talks, moods, scores and plans are kept in the browser, unencrypted, and can be exported or deleted in settings. The server does not store them. With hosted language models, messages leave the server, and free tiers may train on them. Use `MINDLENS_PRIVATE=1` for real patients.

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
| Model A | RoBERTa-base | 91.68% | 3 | ~127K train |
| Model B | DistilBERT | 93.46% | 4 | ~17K train |

These are validation figures on social media posts. No test-set results were saved, and performance on spoken sentences is much weaker: see [docs/FEATURES.md](docs/FEATURES.md#7-machine-learning).

Training curves (kept outside this repository): `notebooks/mindlens_training_curves.png`.

Built by [Dhruv Kumar](https://github.com/kumardhruv88)
