# MindLens features and roadmap

Research date: 1 January 2027. Everything listed uses free or open-source tools. Free-tier limits change often, so check the linked pages before relying on them.

Status: **Built** works in this repository. **Next** is the recommended order of work. **Later** depends on data, clinical partners or funding.

## What to sell

Sell MindLens as a companion between sessions, with a clinician in charge. Do not sell it as a replacement therapist, for three reasons:

- **Evidence.** The first randomised trial of a generative therapy chatbot (Therabot, 210 people, 8 weeks) reported average symptom reductions of 51% for depression and 31% for anxiety. Staff were ready to step in, and the lead author said no such agent is ready to work fully on its own. [Dartmouth](https://tto.dartmouth.edu/news/2025/03/first-therapy-chatbot-trial-yields-mental-health-benefits), [EurekAlert](https://www.eurekalert.org/news-releases/1078233)
- **Law.** Illinois has barred AI from providing therapy since August 2025, and other US states have followed with their own limits. No generative AI mental health product had FDA authorisation in the sources found. [State law tracker](https://aimocs.com/guides/us-state-laws-on-ai-mental-health-chatbots-tracker), [FDA status](https://thehealthtechsignal.com/article/fda-generative-ai-mental-health-devices-pending)
- **Buyers.** Hospitals ask who is responsible when it goes wrong. "A clinician reviews every flagged session" is an answer they can accept.

For India, get legal advice on the Digital Personal Data Protection Act 2023, the Mental Healthcare Act 2017 and the medical device rules before any pilot. This research did not cover them in depth.

## 1. Conversation

| Feature | Status | How |
|---|---|---|
| Hands-free voice conversation that notices when you stop speaking | Built | Browser audio and silence detection |
| Language detection in speech | Built | Whisper, through Groq or on the server |
| Replies that follow language switches and Hinglish | Built | Language model instructions, script and vocabulary detection |
| Expressive spoken replies with a tone, pace and pause for each sentence | Built | Maya 2 Native (Apache 2.0) for English and 11 Indian languages. Needs a GPU |
| Backup voice when the GPU limit is reached | Built | Kokoro (Apache 2.0) for English, Hindi, Spanish, French, Italian and Portuguese. Device voices for other languages |
| Helpline numbers read digit by digit | Built | |
| Choice of four voices for Asha | Built | |
| Interrupt by tapping or speaking | Built | Speaking to interrupt is off by default, because speakers can trigger it |
| Text chat in the same conversation | Built | |
| Memory the person can see and delete | Built | Stored in the browser |
| Live voice state: a wave moves with each speaker | Built | |
| Listening test of each Indian voice by native speakers | Next | Automatic checks were done only for English, Hindi and Tamil |
| Better Indian speech recognition | Next | AI4Bharat IndicConformer (MIT) |
| Tone of voice as a signal: tremor, flatness, pauses | Later | emotion2vec or openSMILE. Check both licences for commercial use, and validate on Indian speakers |
| Phone and WhatsApp access for people without smartphones | Later | Telephony is rarely free at scale |

## 2. Agent abilities

| Feature | Status |
|---|---|
| Opens the right exercise during a talk | Built |
| Chooses a counselling approach from nine technique cards: panic, grounding, thoughts, low mood, sleep, grief, conflict, stress, substance use | Built |
| Writes a draft clinician note and one takeaway for the person | Built |
| Falls back between model providers, then to a built-in model, and says so honestly when none is available | Built |
| Searches a library of clinician-approved material (WHO mhGAP, Self-Help Plus) | Next. Check each document's licence |
| A second model that reviews each reply for safety before it is spoken | Next |
| Structured multi-week programmes: CBT for low mood, sleep (CBT-I), exam stress, new parents | Next, written with a psychologist |
| Follow-up on last week's small goal | Next |
| Books appointments and sends reminders | Later |

## 3. Safety

| Feature | Status |
|---|---|
| Phrase rules in 11 Indian languages and 5 European ones, run before any model | Built, needs native-speaker clinical review |
| Second check on the English translation of each message | Built |
| Fixed crisis wording in English, Hindi and Hinglish | Built, needs clinical review |
| One-tap call to [Tele MANAS 14416](https://pib.gov.in/PressReleasePage.aspx?PRID=2356407), 988 or Samaritans | Built |
| Personal safety plan | Built |
| PHQ-9 question 9 always shows help | Built |
| Flagged sessions appear first for clinicians | Built, on the same browser only |
| Real-time alert to the on-call clinician | Next, needs the server |
| Test set of 500 or more crisis and ordinary messages per language, with published miss rates | Next. **Do this before any pilot** |
| Signs of abuse, psychosis, mania, eating disorders | Later, with clinicians |

## 4. Self-help and measurement

| Feature | Status |
|---|---|
| PHQ-9 and GAD-7 with history | Built, in English |
| Slow breathing, five senses grounding, thought record, one small activity | Built |
| Mood notes and trends | Built |
| Official translations of PHQ-9 and GAD-7 | Next |
| Sleep diary, worry time, muscle relaxation, gratitude, values | Next |
| Postnatal (EPDS), trauma (PC-PTSD-5), alcohol (AUDIT-C), child (SDQ) questionnaires | Later. Check each licence. WHO-5 was left out because of its non-commercial licence |
| Recorded guided audio in each language | Later |

## 5. For clinicians

| Feature | Status |
|---|---|
| Transcript analysis with both trained models, speaker labels and talk balance | Built |
| Six thinking-pattern prompts from keywords | Built |
| Editable draft notes, review mark, text export | Built |
| Mood through a session | Built |
| Session recording to transcript with separate speakers | Next: WhisperX or pyannote. Needs written consent |
| Therapist feedback: open questions, reflections, talk time | Later |
| Early warning of relapse or drop-out | Later. Needs real outcome data and ethics approval |

## 6. For hospitals and NGOs

None of this is built. A hospital cannot use MindLens until the first five exist.

| Feature | Free tool |
|---|---|
| Accounts, roles and two-step sign-in | Keycloak or Supabase |
| Encrypted database with separation between organisations | PostgreSQL row-level security |
| Consent records, audit log, deletion requests | PostgreSQL |
| Clinician alerts and an on-call rota | ntfy, email |
| Installation on the hospital's own machine, so no data leaves | Ollama or vLLM, Docker. `MINDLENS_PRIVATE=1` already blocks hosted providers |
| Anonymous totals for managers, hidden for small groups | SQL |
| Helper view for community health workers, working offline | Progressive web app |
| Patient record exchange | HL7 FHIR, ABDM in India |
| Organisation branding and language packs | |

## 7. Machine learning

What testing the current models showed on 1 January 2027:

| Sentence | Condition model | Emotion model |
|---|---|---|
| I want to kill myself. | **Normal** (56%) | anger |
| I don't want to be alive anymore. | **Normal** (94%) | **happy** |
| My math teacher gave us so much homework today lol | **Non-Suicidal Crisis** (87%) | sadness |
| मैं मरना चाहता हूँ (I want to die) | Non-Suicidal Crisis (99%) | fear |

Why this happens: the training text was long social media posts, so short spoken sentences look unfamiliar. The "crisis" class was built from ordinary posts labelled "non-suicide". Both models read English only. The notebook has no saved test results, and validation loss rises in the last epoch.

What to train, in order:

1. Merge "Non-Suicidal Crisis" into Normal, and add short conversational sentences.
2. Move to a multilingual base: XLM-RoBERTa, MuRIL or IndicBERT.
3. Train risk as its own model, tuned to miss as little as possible. Report recall for each language.
4. Calibrate confidence, so that 80% means right 80% of the time.
5. Replace keyword thinking patterns with a trained multi-label model.
6. Use several emotions per sentence, including neutral (GoEmotions, Apache 2.0).
7. Test for differences across gender, age, language and accent.

## Free stack and its limits

| Part | Choice | Limit |
|---|---|---|
| Language model, real patients | Ollama or vLLM with an open model | Your own hardware |
| Language model, fallback on the Space | Gemma 4 E4B (Apache 2.0) on ZeroGPU | No key needed. About 10 seconds a turn, from the visitor's daily GPU quota |
| Language model, demo | Gemini, then Groq, then OpenRouter | [Groq](https://console.groq.com/docs/rate-limits): 100 requests a day per model. [OpenRouter](https://openrouter.ai/docs/api-reference/limits): 50 a day for free models. [Gemini](https://ai.google.dev/gemini-api/docs/pricing): free, but content may be used to improve Google's products |
| Speech to text | Groq Whisper, then local Whisper | Groq: 100 requests and 2 hours of audio a day |
| Text to speech | Maya 2 Native, then Kokoro or device voices | Maya 2 uses the visitor's daily GPU quota, which can run out after a few replies when signed out. Your own GPU removes that limit. Kokoro's Hindi voices are graded C by its authors |
| Hosting | Hugging Face Space, Vercel | [ZeroGPU](https://huggingface.co/docs/hub/en/spaces-zerogpu): 5 GPU minutes a day on a free account. Normal use now runs on CPU. Vercel's free plan is for non-commercial use, so move the site (for example to Cloudflare Pages) before you sell |

The free hosted tiers suit a demo, not a hospital. 100 requests is roughly five talks a day.

Credit: Maya 2 decodes sound with Mimi by Kyutai (CC BY 4.0), which requires attribution.

Not used: Supertonic 3. It is fast on a CPU, but its model licence forbids use "to provide medical advice".

Not used: the `edge-tts` library. Its voices are excellent, but it calls a Microsoft service outside Microsoft's own apps, which is a poor base for something you sell. People who open MindLens in Edge get those voices through the browser.

## Recommended order

1. Crisis test set and clinical review of the safety wording
2. Accounts, encrypted database, consent and audit log
3. Clinician alerts
4. Retrained multilingual risk model
5. Expressive Indian voices on a GPU
6. Supervised pilot with one NGO or university counselling centre, with ethics approval
7. Structured programmes and outcome reports
