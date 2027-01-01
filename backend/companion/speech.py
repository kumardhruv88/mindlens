"""Speech in and out using free models that run on a CPU."""
import base64
import io
import os
import threading
from pathlib import Path

import httpx

from . import delivery
from .language import CODES
from .llm import private_mode

MAX_AUDIO_BYTES = 12 * 1024 * 1024
MAX_SPEECH_CHARS = 600
CACHE = Path(os.getenv("MINDLENS_CACHE", Path.home() / ".cache" / "mindlens"))
KOKORO_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
KOKORO_MODEL = os.getenv("KOKORO_MODEL", "kokoro-v1.0.onnx")

# language: (Kokoro voice, espeak language)
VOICES = {
    "en": ("af_heart", "en-us"), "hi": ("hf_alpha", "hi"), "es": ("ef_dora", "es"),
    "fr": ("ff_siwis", "fr-fr"), "it": ("if_sara", "it"), "pt": ("pf_dora", "pt-br"),
}

_lock = threading.Lock()
_whisper = {}
_kokoro = None


def _get_whisper(role: str = "transcribe"):
    """A light model finds the language, then a better one transcribes. Faster than one model doing both."""
    name = os.getenv("WHISPER_MODEL", "small") if role == "transcribe" else os.getenv("WHISPER_DETECTOR", "base")
    with _lock:
        if name not in _whisper:
            from faster_whisper import WhisperModel
            _whisper[name] = WhisperModel(name, device="cpu", compute_type="int8")
    return _whisper[name]


def _download(name: str) -> Path:
    target = CACHE / name
    if not target.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        partial = target.with_suffix(target.suffix + ".part")
        with httpx.stream("GET", KOKORO_URL + name, follow_redirects=True, timeout=120) as response:
            response.raise_for_status()
            with open(partial, "wb") as handle:
                for chunk in response.iter_bytes(1 << 20):
                    handle.write(chunk)
        partial.replace(target)
    return target


def _get_kokoro():
    global _kokoro
    with _lock:
        if _kokoro is None:
            from kokoro_onnx import Kokoro
            _kokoro = Kokoro(str(_download(KOKORO_MODEL)), str(_download("voices-v1.0.bin")))
    return _kokoro


def _groq(audio: bytes, language: str) -> dict | None:
    key = os.getenv("GROQ_API_KEY")
    if not key or private_mode():
        return None
    data = {"model": os.getenv("GROQ_STT_MODEL", "whisper-large-v3-turbo"), "response_format": "verbose_json", "temperature": "0"}
    if language:
        data["language"] = language
    try:
        response = httpx.post("https://api.groq.com/openai/v1/audio/transcriptions", timeout=30, data=data,
                              headers={"Authorization": f"Bearer {key}"}, files={"file": ("speech.webm", audio)})
        response.raise_for_status()
        body = response.json()
        segments = body.get("segments") or []
        if segments and all(s.get("no_speech_prob", 0) > 0.6 for s in segments):
            return {"text": "", "language": "", "engine": "groq"}
        detected = str(body.get("language") or language).lower()
        return {"text": body["text"].strip(), "language": CODES.get(detected, detected), "engine": "groq"}
    except (httpx.HTTPError, KeyError, ValueError) as error:
        print("Groq transcription failed, using local Whisper:", type(error).__name__)
        return None


def _decode(audio: bytes):
    """Any browser format to 16 kHz mono. faster-whisper's own decoder breaks on recent PyAV."""
    import av
    import numpy as np
    resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
    chunks = []
    try:
        with av.open(io.BytesIO(audio)) as container:
            for frame in container.decode(audio=0):
                chunks += [out.to_ndarray().reshape(-1) for out in resampler.resample(frame)]
            chunks += [out.to_ndarray().reshape(-1) for out in resampler.resample(None)]
    except (av.error.FFmpegError, IndexError) as error:
        raise ValueError("The recording could not be read") from error
    if not chunks:
        raise ValueError("The recording is empty")
    return np.concatenate(chunks).astype(np.float32) / 32768.0


def _local(audio: bytes, language: str) -> dict:
    samples = _decode(audio)
    if not language:
        language = _get_whisper("detect").detect_language(samples, vad_filter=True)[0]
        # See transcribe(): spoken Hindi is often taken for Urdu.
        language = "hi" if language == "ur" else language
    segments, _ = _get_whisper().transcribe(samples, language=language, beam_size=1, vad_filter=True,
                                            condition_on_previous_text=False, without_timestamps=True)
    text = " ".join(s.text.strip() for s in segments if s.no_speech_prob < 0.7).strip()
    return {"text": text, "language": language if text else "", "engine": "whisper-local"}


def transcribe(audio_base64: str, language: str = "") -> dict:
    """Detect the language and transcribe. `language` forces one; empty means auto."""
    language = "hi" if language == "hi-Latn" else language
    audio = base64.b64decode((audio_base64 or "").split(",")[-1])
    if not audio or len(audio) > MAX_AUDIO_BYTES:
        raise ValueError("Recording is empty or too long")

    def run(code):
        return _groq(audio, code) or _local(audio, code)

    result = run(language)
    # Whisper often writes spoken Hindi in Urdu script. Urdu speakers can select Urdu in settings.
    if not language and result["language"] == "ur":
        result = run("hi")
    return result


def speak(text: str, language: str = "en", pace: float = 1, tone: str = delivery.DEFAULT) -> dict:
    """Return MP3 audio, or supported=False so the browser can use its own voice.

    Runs on the CPU, so it has no daily limit. Tones change its speed, loudness and pauses.
    """
    text = (text or "").strip()[:MAX_SPEECH_CHARS]
    if not text or language not in VOICES:
        return {"supported": False, "audio": ""}
    import soundfile
    from .voice import finish
    tone = tone if tone in delivery.TONES else delivery.DEFAULT
    voice, code = VOICES[language]
    # Kokoro and finish() both work at 24 kHz.
    samples, rate = _get_kokoro().create(delivery.readable(text), voice=voice, speed=1.0, lang=code)
    samples = finish(samples, tone, float(pace))
    if not len(samples):
        return {"supported": False, "audio": ""}
    buffer = io.BytesIO()
    soundfile.write(buffer, samples, rate, format="MP3")
    return {"supported": True, "audio": base64.b64encode(buffer.getvalue()).decode(), "engine": "kokoro",
            "pause": delivery.TONES[tone]["pause"]}


def warm_up():
    """Load speech models in the background so the first conversation is not slow."""
    def load():
        for loader in (lambda: _get_whisper("detect"), _get_whisper, _get_kokoro):
            try:
                loader()
            except Exception as error:  # the app still works as text chat
                print("Speech model not ready:", type(error).__name__, error)
    threading.Thread(target=load, daemon=True).start()
