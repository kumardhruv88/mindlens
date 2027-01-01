"""Cheap language identification for typed text. Speech uses Whisper's own detection."""
import re

SCRIPTS = [
    ("hi", r"[\u0900-\u097F]"), ("bn", r"[\u0980-\u09FF]"), ("pa", r"[\u0A00-\u0A7F]"),
    ("gu", r"[\u0A80-\u0AFF]"), ("or", r"[\u0B00-\u0B7F]"), ("ta", r"[\u0B80-\u0BFF]"),
    ("te", r"[\u0C00-\u0C7F]"), ("kn", r"[\u0C80-\u0CFF]"), ("ml", r"[\u0D00-\u0D7F]"),
    ("ur", r"[\u0600-\u06FF]"),
]
HINGLISH = set(
    "hai hain hoon hun nahi nahin mujhe mera meri mere kya kyu kyun kaise bahut bohot accha acha raha rahi rahe "
    "karna karu karun aur lekin kuch koi yaar ghar dil mann chahta chahti lagta lagti tha thi aap tum main mein "
    "pareshan dukhi neend akela akeli khud".split()
)
AMBIGUOUS = {"main", "tum", "the", "hun"}

NAMES = {
    "en": "English", "hi": "Hindi", "hi-Latn": "Hinglish (Hindi in Latin script)", "bn": "Bengali", "pa": "Punjabi",
    "gu": "Gujarati", "or": "Odia", "ta": "Tamil", "te": "Telugu", "kn": "Kannada", "ml": "Malayalam", "mr": "Marathi",
    "ur": "Urdu", "es": "Spanish", "fr": "French", "de": "German", "pt": "Portuguese", "it": "Italian", "ar": "Arabic",
}
CODES = {name.lower(): code for code, name in NAMES.items() if code != "hi-Latn"}


def detect(text: str, hint: str = "") -> str:
    """Script first, then Hinglish vocabulary, then the caller's hint, then English."""
    for code, pattern in SCRIPTS:
        if len(re.findall(pattern, text or "")) >= 2:
            # Scripts shared by several languages: trust a hint that fits.
            if code == "hi" and hint in ("mr", "ne"):
                return hint
            if code == "ur" and hint in ("ar", "fa"):
                return hint
            return code
    words = re.findall(r"[a-z']+", (text or "").lower())
    hits = [w for w in words if w in HINGLISH and w not in AMBIGUOUS]
    if len(hits) >= 2 or (hits and len(words) <= 4):
        return "hi-Latn"
    latin_hints = {"en", "es", "fr", "de", "pt", "it", "hi-Latn"}
    return hint if hint in latin_hints else "en"
