"""How a reply is performed: which tone each sentence gets, and the pause after it."""
import re

from .safety import HELPLINES

# tempo: playback speed. pause: silence after the sentence, in ms. warmth: sampling temperature,
# higher gives more melody. gain: loudness in dB relative to normal.
TONES = {
    "warm": {"tempo": 0.98, "pause": 380, "warmth": 0.95, "gain": 0.0},
    "gentle": {"tempo": 0.94, "pause": 520, "warmth": 0.9, "gain": -2.0},
    "calm": {"tempo": 0.92, "pause": 620, "warmth": 0.8, "gain": -1.5},
    "steady": {"tempo": 0.95, "pause": 450, "warmth": 0.75, "gain": 0.0},
    "curious": {"tempo": 1.0, "pause": 350, "warmth": 1.0, "gain": 0.0},
    "hopeful": {"tempo": 1.0, "pause": 380, "warmth": 1.0, "gain": 0.5},
}
DEFAULT = "warm"
MAX_LINES = 8
MAX_LINE = 220
SHORT = 22  # very short lines make the voice unstable, so they join a neighbour

_SENTENCE = re.compile(r"(?<=[.!?।॥؟…])\s+")
_CLAUSE = re.compile(r"(?<=[,;:،])\s+")
_DIGITS = re.compile(r"(?<![\d.,])\d[\d -]{3,}\d(?![\d.,]*\d)")
_HELPLINES = re.compile(r"(?<!\d)(?:" + "|".join(sorted(
    {re.escape(h[k]) for h in HELPLINES.values() for k in ("number", "emergency")}, key=len, reverse=True)) + r")(?!\d)")


def _pack(parts: list[str], limit: int) -> list[str]:
    out = []
    for part in parts:
        if out and len(out[-1]) + len(part) < limit:
            out[-1] += " " + part
        else:
            out.append(part)
    return out


def split_lines(text: str) -> list[str]:
    lines = []
    for sentence in _SENTENCE.split(re.sub(r"\s+", " ", text or "").strip()):
        if not sentence:
            continue
        pieces = [sentence] if len(sentence) <= MAX_LINE else _pack(_CLAUSE.split(sentence), MAX_LINE)
        for piece in pieces:
            if lines and (len(lines[-1]) < SHORT or len(piece) < SHORT) and len(lines[-1]) + len(piece) < MAX_LINE:
                lines[-1] += " " + piece
            else:
                lines.append(piece)
    return lines[:MAX_LINES - 1] + [" ".join(lines[MAX_LINES - 1:])] if len(lines) > MAX_LINES else lines


def direct(spoken: str, tones=None, risk: str = "none") -> list[dict]:
    """Pair every line with a tone. In a crisis the voice stays steady whatever the model asked for."""
    lines = split_lines(spoken)
    tones = [str(t).strip().lower() for t in tones] if isinstance(tones, list) else []
    tones = [t if t in TONES else DEFAULT for t in tones] or [DEFAULT]
    plan = []
    for i, line in enumerate(lines):
        # The model gives one tone per sentence, and short sentences may have been joined since.
        tone = tones[min(i * len(tones) // len(lines), len(tones) - 1)]
        if risk == "active":
            tone = "steady"
        elif risk == "passive" and tone in ("hopeful", "curious"):
            tone = "gentle"
        plan.append({"text": line, "tone": tone})
    return plan


def readable(text: str) -> str:
    """Phone numbers are read digit by digit: "1, 4, 4, 1, 6", never "fourteen thousand"."""
    def spell(match):
        return ", ".join(re.sub(r"\D", "", match.group(0)))
    text = re.sub(r"[\[\]{}<>|*_#`]", " ", text)  # markup would be taken as voice commands
    return re.sub(r"\s+", " ", _DIGITS.sub(spell, _HELPLINES.sub(spell, text))).strip()
