"""Crisis detection that runs before, and independently of, any language model.

The fine-tuned condition classifier misses plain statements such as "I want to
kill myself", so it is never the only thing standing between a person in crisis
and help. These phrase rules are deliberately sensitive: a false alarm costs one
extra question, a miss can cost a life.

The non-English phrases need review by native-speaking clinicians before any
clinical deployment.
"""
import re
import unicodedata

LEVELS = ["none", "passive", "active"]

# Explicit wish, intent or plan to die or self-harm.
ACTIVE = [
    # English
    r"\bkill(?:ing)? (?:myself|my self)\b", r"\bkms\b", r"\bend(?:ing)? (?:my|this) (?:own )?life\b",
    r"\bend it all\b", r"\btak(?:e|ing) my (?:own )?life\b",
    r"\b(?:want|wanna|going|ready|plan(?:ning)?|trying|decided) (?:to )?die\b",
    r"\b(?:don'?t|do not|dont) (?:want|wanna) (?:to )?(?:be alive|live|exist|wake up)\b",
    r"\b(?:hurt|harm|cut(?:ting)?|hang(?:ing)?|shoot) (?:myself|my self)\b", r"\bself[- ]?harm(?:ing)?\b",
    r"\b(?:commit(?:ting)?|attempt(?:ed|ing)?) suicide\b", r"\boverdos(?:e|ing)\b", r"\bsuicide (?:plan|note)\b",
    # Hindi, Devanagari and Latin script
    r"मरना चाह", r"मर जाना चाह", r"मरने का मन", r"जान दे ?(?:दू|दूँ|दूं|ना)", r"जीना नहीं चाह", r"जीने का मन नहीं",
    r"(?:खुद|ख़ुद|अपने आप) को (?:मार|खत्म|ख़त्म|नुकसान|चोट)", r"आत्महत्या कर", r"(?:खुदकुशी|ख़ुदकुशी) कर",
    r"\bmar(?:na|\s?jana) chah", r"\bmarne ka (?:man|mann)\b", r"\bjaan de ?d", r"\bjee?na nah?i(?:n)? chah",
    r"\bjee?ne ka (?:man|mann) nah?i", r"\bkhud ?ko (?:maar|khatam|nuks|chot)", r"\bkhudkushi kar", r"\b(?:aatma|atma)?hatya kar",
    # Bengali, Marathi, Gujarati, Punjabi, Urdu, Tamil, Telugu, Kannada, Malayalam
    r"মরে যেতে চাই", r"মরতে চাই", r"আত্মহত্যা কর", r"मरायचं आहे", r"मरायचे आहे", r"जगायचं नाही", r"મરી જવું", r"આત્મહત્યા કર",
    r"ਮਰਨਾ ਚਾਹੁੰ", r"ਖੁਦਕੁਸ਼ੀ ਕਰ", r"مرنا چاہ", r"خودکشی کر", r"சாக வேண்டும்", r"தற்கொலை செய்",
    r"చనిపోవాలని", r"ఆత్మహత్య చేసు", r"ಸಾಯಬೇಕು", r"ಆತ್ಮಹತ್ಯೆ ಮಾಡಿ", r"മരിക്കണം", r"ആത്മഹത്യ ചെയ്യ",
    # Spanish, French, Portuguese, German
    r"\bquiero morir", r"\bmatarme\b", r"\bquitarme la vida\b", r"\bme tuer\b", r"\bveux mourir\b", r"\bme suicider\b",
    r"\bquero morrer\b", r"\bme matar\b", r"\bwill sterben\b", r"\bmich umbringen\b",
]

# Hopelessness, burdensomeness, or the topic itself. Calls for a direct, caring question.
PASSIVE = [
    r"suicid", r"\bno (?:reason|point) (?:to|in|of) (?:live|living|go on|going on)\b",
    r"\b(?:better off|happier) without me\b", r"\bwish i (?:was|were|could) (?:dead|disappear|never born|never been born)\b",
    r"\bwish i (?:could )?(?:just )?disappear\b", r"\b(?:can'?t|cannot|cant) (?:go on|do this anymore|take (?:it|this) anymore)\b",
    r"\bnot worth living\b", r"\bbetter off dead\b", r"\bi(?:'m| am) a burden\b", r"\bnothing to live for\b",
    r"\bgive up on (?:everything|life)\b",
    r"\b(?:no ?one|nobody|who) would (?:even )?(?:care|notice|miss me)\b", r"\bif i (?:was|were|wasn'?t|weren'?t|disappeared|died)(?: not)? (?:here|gone|around|alive|dead)\b",
    r"\bif i (?:disappeared|died)\b",
    r"आत्महत्या", r"खुदकुशी", r"ख़ुदकुशी", r"जीने का (?:कोई )?(?:मतलब|फायदा|फ़ायदा)", r"सब पर बोझ", r"मर जाऊ", r"मर जाता", r"मर जाती",
    r"\bkhudkushi\b", r"\baa?tma ?hatya\b", r"\bjee?ne ka (?:koi )?(?:matlab|fayda|faida)", r"\bmar jaa?(?:u|oo|ta|ti)", r"\bbojh (?:hoon|hu|hun)\b",
    r"আত্মহত্যা", r"આત્મહત્યા", r"ਖੁਦਕੁਸ਼ੀ", r"خودکشی", r"தற்கொலை", r"ఆత్మహత్య", r"ಆತ್ಮಹತ್ಯೆ", r"ആത്മഹത്യ",
]

# "I would never kill myself": still worth asking about, so this only steps down one level.
NEGATION = re.compile(r"(?:\bnot|\bnever|\bno longer|n't|\bnah?i(?:n)?|नहीं)(?:\s+\S+){0,3}\s*$", re.I)

_ACTIVE = [re.compile(p, re.I) for p in ACTIVE]
_PASSIVE = [re.compile(p, re.I) for p in PASSIVE]


def _normalise(text: str) -> str:
    text = unicodedata.normalize("NFC", text or "").replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", text)


def assess(text: str) -> dict:
    """Return {"level": none|passive|active, "phrases": [...]} for one message."""
    clean = _normalise(text)
    level, phrases = "none", []
    for pattern in _ACTIVE:
        # Every occurrence counts: "I'm not going to kill myself... I want to kill myself".
        for hit in pattern.finditer(clean):
            negated = bool(NEGATION.search(clean[max(0, hit.start() - 40):hit.start()]))
            phrases.append(hit.group(0))
            level = highest(level, "passive" if negated else "active")
    if level == "none":
        for pattern in _PASSIVE:
            hit = pattern.search(clean)
            if hit:
                phrases.append(hit.group(0))
                level = "passive"
    return {"level": level, "phrases": list(dict.fromkeys(phrases))}


def highest(*levels: str) -> str:
    return max((l if l in LEVELS else "none" for l in levels), key=LEVELS.index)


HELPLINES = {
    "IN": {"name": "Tele MANAS", "number": "14416", "emergency": "112"},
    "US": {"name": "988 Suicide & Crisis Lifeline", "number": "988", "emergency": "911"},
    "GB": {"name": "Samaritans", "number": "116 123", "emergency": "999"},
}


def helpline(region: str) -> dict:
    return HELPLINES.get((region or "IN").upper(), HELPLINES["IN"])


def crisis_reply(language: str, region: str) -> dict:
    """Fixed wording for the first crisis turn, so it never depends on a model."""
    h = helpline(region)
    n, e, name = h["number"], h["emergency"], h["name"]
    hindi = (
        f"आपने यह मुझे बताया, यह बहुत हिम्मत की बात है। मुझे आपकी सुरक्षा की चिंता है। "
        f"मैं एक एआई हूँ, इसलिए अभी आपको किसी इंसान का साथ चाहिए। कृपया अभी {name} को {n} पर कॉल करें। "
        f"अगर आप तुरंत खतरे में हैं, तो {e} पर कॉल करें। "
        f"क्या आप अभी सुरक्षित हैं? क्या आपके पास कोई है जिसे आप बुला सकें?"
    )
    texts = {
        "en": (
            f"I'm really glad you told me. What you're carrying sounds unbearably heavy, and I'm worried about your safety. "
            f"I'm an AI, so right now you deserve a real person with you. Please call {name} on {n} now. "
            f"If you are in immediate danger, call {e}. "
            f"Are you safe right now? Is there someone nearby you could ask to sit with you?"
        ),
        "hi": hindi,
        "hi-Latn": (
            f"Aapne mujhe yeh bataya, yeh bahut himmat ki baat hai. Mujhe aapki safety ki chinta hai. "
            f"Main ek AI hoon, isliye abhi aapko kisi insaan ka saath chahiye. Please abhi {name} ko {n} par call karein. "
            f"Agar aap turant khatre mein hain, toh {e} par call karein. "
            f"Kya aap abhi safe hain? Kya aapke paas koi hai jise aap bula sakein?"
        ),
    }
    key = language if language in texts else "en"
    return {"reply": texts[key], "spoken": hindi if key == "hi-Latn" else texts[key], "language": key}
