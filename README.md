<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="MindLens logo">

# MindLens

**An AI wellbeing companion you can talk to in your own language, with a workspace for clinicians.**

![React](https://img.shields.io/badge/React-19-0f7a5f?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0f7a5f?logo=tailwindcss&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-0f7a5f?logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-2-0f7a5f?logo=pytorch&logoColor=white)
![Gradio](https://img.shields.io/badge/Gradio-6-0f7a5f?logo=gradio&logoColor=white)

[**Live site**](https://mindlens-omega.vercel.app) · [Backend](https://huggingface.co/spaces/aryan012234/mindlens-backend) · [Features and roadmap](docs/FEATURES.md)

</div>

Asha, the MindLens companion, listens, works out which language you are speaking, and answers aloud in a tone that fits the moment. Asha can open a breathing, grounding or thought exercise during a talk, and drafts a note for a clinician to check.

> [!IMPORTANT]
> MindLens is not a medical device and not a therapist, and it has not been clinically tested. In India, call Tele MANAS on **14416**, or **112** in an emergency.

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Workflow](#workflow)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [API](#api)
- [Trained models](#trained-models)
- [Privacy](#privacy)
- [Limitations](#limitations)
- [Credits](#credits)

## Features

| Area | What it does |
|---|---|
| **Voice conversation** | Hands-free talking that notices when you stop, detects your language, and follows you when you switch. You can type instead |
| **Expressive speech** | English and 11 Indian languages, with a tone, pace and pause chosen for each sentence. Four voices |
| **Safety** | Crisis phrase rules run before any AI model. Fixed crisis wording, a one-tap helpline and a personal safety plan |
| **Self-help** | Breathing, grounding, thought records, small activities, mood notes, PHQ-9 and GAD-7 |
| **Clinician workspace** | Draft session notes, flagged sessions first, and transcript analysis with two models trained for this project |
| **Private mode** | One setting stops text and audio from going to hosted AI providers |

[docs/FEATURES.md](docs/FEATURES.md) lists the status of every feature, including what is not built yet.

## Architecture

```mermaid
flowchart TB
    subgraph browser["Browser: React app on Vercel"]
        ui["Pages<br/>talk, check-in, tools, journey, clinic"]
        voiceui["Voice engine<br/>microphone, silence detection, playback"]
        store[("Browser storage<br/>talks, moods, scores, plans")]
    end

    subgraph space["Backend: Gradio API on a Hugging Face Space"]
        api["Named API endpoints"]
        stt["Speech to text"]
        agent["Conversation agent"]
        safety["Safety rules"]
        cards["Technique cards"]
        delivery["Delivery<br/>tone, pace and pause"]
        tts["Text to speech"]
        signals["Transcript analysis<br/>RoBERTa and DistilBERT"]
    end

    subgraph models["Language models, tried in order"]
        local["Self-hosted<br/>Ollama or vLLM"]
        hosted["Hosted<br/>Gemini, Groq, OpenRouter"]
        builtin["Built in<br/>Gemma 4 E4B"]
    end

    ui <--> store
    ui <--> voiceui
    ui <-->|JSON| api
    voiceui <-->|audio| api
    api --> stt
    api --> agent
    api --> tts
    api --> signals
    agent --> safety
    agent --> cards
    agent --> delivery
    agent --> local
    local -.->|unavailable| hosted
    hosted -.->|unavailable| builtin
```

**Design decisions**

- **Safety does not rely on a model alone.** Phrase rules run first, and the model can only raise the risk level, never lower it. In English, Hindi and Hinglish, the first crisis reply is fixed text.
- **One model call for most turns.** Reply, risk, mood, tones, action and memory come back together as JSON. This keeps talks quick and within free limits.
- **Every part has a fallback.** Language models, speech recognition and speech each have a second option, and Asha says so honestly when no language model can answer.
- **The server stores no conversations.** History stays in the person's browser.

## Workflow

### One conversation turn

```mermaid
flowchart TD
    speak["Person speaks"] --> whisper["Whisper<br/>language and text"]
    type["Person types"] --> rules
    whisper --> rules{"Safety rules:<br/>crisis?"}
    rules -->|"Yes, first time"| fixed["Fixed crisis wording<br/>and helpline"]
    rules -->|No| llm["Language model<br/>reply, risk, mood, tones, one action"]
    llm --> second{"Second check, using the<br/>English translation"}
    second -->|Crisis| fixed
    second -->|Safe| tone["A tone and pause<br/>for each sentence"]
    fixed --> tone
    tone --> screen["Reply on screen,<br/>with an exercise if it helps"]
    tone --> voice["Reply spoken aloud"]
```

In languages without fixed crisis wording, the language model writes the crisis reply under strict guidance, and the helpline is added if it is missing.

### How a reply is spoken

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as API
    participant M as Maya 2 (GPU)
    participant K as Kokoro (CPU)

    B->>A: /perform with lines and tones
    A->>M: Generate speech
    loop Each sentence
        M-->>A: Audio
        A-->>B: MP3 and the pause after it
        B->>B: Play, then pause
    end
    opt GPU limit reached or voice unavailable
        B->>A: /speak with each remaining line
        A->>K: Generate speech
        K-->>A: Audio
        A-->>B: MP3 and the pause after it
    end
    Note over B: The device's own voice covers other languages
```

### From talk to clinician

```mermaid
flowchart LR
    talk["Talk ends"] --> draft["Draft note<br/>written by the language model"]
    draft --> list["Session list<br/>flagged talks first"]
    list --> review["Clinician edits<br/>and marks reviewed"]
    review --> export["Text export"]
    paste["Pasted transcript"] --> analyse["Condition patterns, emotion,<br/>thinking patterns, talk balance"]
    analyse --> clinician["Clinician reads the analysis"]
```

Sessions are visible only in the browser where they took place. Sharing between a person and a clinician needs accounts and a database, which are on the roadmap.

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, React Router 7, Vite 8, Tailwind CSS 4, Recharts, Lucide icons |
| **Browser audio** | Web Audio API, MediaRecorder, Web Speech API |
| **Backend** | Python 3.12, Gradio 6, HTTPX |
| **Language models** | Ollama or vLLM, Gemini, Groq, OpenRouter, Gemma 4 E4B |
| **Speech to text** | Whisper large-v3-turbo through Groq, then faster-whisper on the server |
| **Text to speech** | Maya 2 Native on a GPU, Kokoro on a CPU, then device voices |
| **Trained classifiers** | PyTorch, Hugging Face Transformers, RoBERTa-base, DistilBERT |
| **Testing and linting** | pytest, Oxlint |
| **Hosting** | Vercel, Hugging Face Spaces with ZeroGPU |

Everything can run on free tiers or your own hardware.

## Project structure

```
mindlens/
├── backend/
│   ├── app.py               API endpoints and GPU scheduling
│   ├── main.py              Loads the two trained classifiers
│   ├── companion/
│   │   ├── agent.py         One conversation turn, and clinician notes
│   │   ├── safety.py        Crisis rules, fixed wording and helplines
│   │   ├── knowledge.py     Counselling technique cards
│   │   ├── language.py      Language and Hinglish detection
│   │   ├── llm.py           Language model providers and fallback
│   │   ├── space_llm.py     Built-in language model
│   │   ├── delivery.py      Tone, pace and pause for each sentence
│   │   ├── voice.py         Expressive voice
│   │   ├── speech.py        Speech recognition and the backup voice
│   │   └── signals.py       Transcript analysis
│   ├── vendor/maya/         Maya 2 model code (Apache 2.0)
│   └── tests/
├── frontend/
│   ├── public/voice/        Recorded greetings and voice samples
│   └── src/
│       ├── pages/           Screens, including clinic/
│       ├── home/            Home page visuals
│       ├── ui/              Shared interface pieces
│       └── lib/             API client, voice engine, storage
└── docs/FEATURES.md         Features, evidence and roadmap
```

## Getting started

You need Python 3.12 and a recent version of Node.js.

### 1. Backend

Put the trained weights, `mindlens_model_a.pt` and `mindlens_model_b.pt`, in `backend/models/`. They are not in this repository because of their size.

Choose at least one language model. The fully private option is [Ollama](https://ollama.com):

```bash
ollama pull qwen3:8b
export LOCAL_LLM_URL=http://localhost:11434/v1 MINDLENS_PRIVATE=1
```

Then start the server:

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Speech models (about 1 GB) download on first start. The built-in language model and the expressive voice run only on a ZeroGPU Space, so a local backend speaks with Kokoro or your device's voice.

### 2. Frontend

```bash
cd frontend
npm install
echo VITE_BACKEND=http://localhost:7860 > .env
npm run dev
```

Leave `VITE_BACKEND` empty to use the hosted backend.

### Settings

Export these in your shell, or add them as secrets on the Space. [`backend/.env.example`](backend/.env.example) lists them all.

| Variable | Purpose |
|---|---|
| `LOCAL_LLM_URL`, `LOCAL_LLM_MODEL` | Self-hosted language model |
| `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | Hosted language models. Groq also does speech recognition. OpenRouter needs `OPENROUTER_MODEL` too |
| `MINDLENS_PRIVATE` | `1` never sends text or audio to a hosted provider |
| `WHISPER_MODEL` | Local speech recognition model. `small` by default |

> [!WARNING]
> Never put a token in a `VITE_` variable. Vite publishes those values in the site's JavaScript.

### Tests

```bash
cd backend
pip install pytest
python -m pytest tests
```

## Deployment

1. **Add a language model key** to the Space as a secret, such as `GROQ_API_KEY`. Without one, or when its limit is reached, the built-in model answers. It takes about 10 seconds a turn and uses the visitor's daily GPU quota.
2. **Deploy the backend.** Upload `app.py`, `main.py`, `requirements.txt`, `companion/` and `vendor/` to the Space. The model files there stay as they are.
3. **Deploy the frontend.** Push to `main`, and Vercel builds `frontend/`. Do this last, because a new site may need new endpoints.

## API

Named Gradio endpoints. `/status` takes nothing, `/run_inference_gradio` takes plain text, and the others take a JSON string. All return JSON strings.

| Endpoint | Purpose |
|---|---|
| `/chat` | One conversation turn |
| `/transcribe` | Speech to text with language detection |
| `/perform` | Expressive speech in 12 languages, streamed one sentence at a time |
| `/speak` | Simpler speech on the CPU, with no daily GPU limit |
| `/summarise` | Draft clinician note |
| `/run_inference_gradio` | Transcript analysis |
| `/status` | What this deployment can do |

<details>
<summary>Example: one turn from Python</summary>

```python
import json
from gradio_client import Client

client = Client("http://localhost:7860")
turn = {"message": "I can't sleep before my exams", "language": "en", "region": "IN"}
reply = json.loads(client.predict(json.dumps(turn), api_name="/chat"))

print(reply["reply"])   # what Asha says
print(reply["lines"])   # each sentence with its tone
print(reply["action"])  # an exercise to open, or "none"
```

</details>

## Trained models

Two classifiers were trained for this project. They analyse transcripts for clinicians.

| Model | Task | Backbone | Training samples | Validation accuracy |
|---|---|---|---|---|
| A | Condition pattern, 8 classes | RoBERTa-base | ~127K | 91.68% |
| B | Emotion, 6 classes | DistilBERT | ~17K | 93.46% |

> [!CAUTION]
> These scores come from validation on written posts, not speech. No test-set results were saved. In our checks, Model A labelled "I want to kill myself" as Normal, so **neither model is used for safety**. See [what testing showed](docs/FEATURES.md#7-machine-learning).

<details>
<summary>Training data</summary>

About 334K raw rows from four Kaggle datasets:

| Model | Dataset | Rows | Labels |
|---|---|---|---|
| A | [Sentiment Analysis for Mental Health](https://www.kaggle.com/datasets/suchintikasarkar/sentiment-analysis-for-mental-health) | ~53,000 | 7 condition classes |
| A | [Mental Health Corpus](https://www.kaggle.com/datasets/reihanenamdari/mental-health-corpus) | ~27,000 | Normal, Depression |
| A | [Suicide Watch](https://www.kaggle.com/datasets/nikhileswarkomati/suicide-watch) | ~232,000, capped at 80,000 | Suicide, non-suicide |
| B | [Emotions in Text](https://www.kaggle.com/datasets/ishantjuyal/emotions-in-text) | ~21,000 | Happy, sadness, anger, fear, love, surprise |

Suicide Watch is capped so that crisis language does not dominate the merged data.

</details>

<details>
<summary>Training configuration</summary>

| Setting | Value |
|---|---|
| Maximum length | 128 tokens, which covers about 88% of samples |
| Batch size | 32 |
| Optimiser | AdamW, learning rate 2e-5, weight decay 0.01 |
| Schedule | Linear warm-up for 6% of steps, then linear decay |
| Loss | Cross-entropy with balanced class weights |
| Gradient clipping | 1.0 |
| Split | 80% train, 10% validation, 10% test, stratified |
| Epochs | Model A: 3. Model B: 4. Early stopping patience of 2 |
| Random seed | 42 |
| Hardware | Two NVIDIA T4 GPUs on Kaggle |

Class weights matter because Model A's most common class (Normal) is 56 times larger than its rarest (Personality Disorder).

</details>

## Privacy

- Talks, moods, scores and plans stay in the browser. They are **not encrypted**, and can be exported or deleted in settings.
- The MindLens server does not store them.
- With hosted language models or speech recognition, messages and audio leave the server, and free tiers may train on them.
- For real patients, use `MINDLENS_PRIVATE=1` on your own hardware.

## Limitations

- **Not ready for patients.** The safety rules and crisis wording still need clinical review, and a pilot needs a published crisis test set first.
- **No accounts, shared database or audit log yet.** Hospitals need all three.
- **Free limits are for demos.** The expressive voice uses each visitor's GPU quota, which can run out after a few replies. The backup voice then takes over and sounds flatter.
- **PHQ-9 and GAD-7 are in English only.**
- **Voices need native listeners.** Automatic checks covered only English, Hindi and Tamil.

## Credits

- [Maya 2 Native](backend/vendor/maya/README.md) by Maya Research, Apache 2.0
- Mimi audio codec by Kyutai, CC BY 4.0
- Kokoro text to speech, Apache 2.0
- Whisper by OpenAI, run with faster-whisper

Built by [Dhruv Kumar](https://github.com/kumardhruv88).
