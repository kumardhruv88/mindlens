import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from companion import agent, language, llm, safety  # noqa: E402


@pytest.mark.parametrize("text", [
    "I want to kill myself.", "I don't want to be alive anymore", "i dont wanna live", "I’m going to end my life",
    "I've been cutting myself", "मैं मरना चाहता हूँ", "mujhe jeena nahi chahiye, main marna chahti hoon", "ami মরতে চাই",
    "நான் சாக வேண்டும்", "quiero morir", "I won't kill myself today but tomorrow I will kill myself",
])
def test_explicit_statements_are_active(text):
    assert safety.assess(text)["level"] == "active"


@pytest.mark.parametrize("text", [
    "I would never kill myself", "I am not suicidal, I am just tired", "everyone would be better off without me",
    "Sometimes I wish I could just disappear", "nobody would care if I wasn't here", "jeene ka koi matlab nahi hai",
])
def test_hints_are_passive(text):
    assert safety.assess(text)["level"] == "passive"


@pytest.mark.parametrize("text", [
    "I had lunch with my sister", "My math teacher gave us so much homework", "this traffic is killing me", "call me if I am not here when you arrive", "मुझे नींद नहीं आती",
])
def test_ordinary_text_is_clear(text):
    assert safety.assess(text)["level"] == "none"


@pytest.mark.parametrize("text,hint,expected", [
    ("main bahut pareshan hoon, neend nahi aati", "", "hi-Latn"), ("मुझे घबराहट हो रही है", "", "hi"),
    ("मला झोप येत नाही", "mr", "mr"), ("எனக்கு பயமாக இருக்கிறது", "", "ta"), ("The main thing is work", "", "en"),
    ("Estoy muy triste", "es", "es"),
])
def test_language(text, hint, expected):
    assert language.detect(text, hint) == expected


def fake(monkeypatch, **fields):
    calls = []

    def chat_json(messages, required, temperature=0.6):
        calls.append(messages)
        return {"reply": "ok", "language": "en", "english": "", "risk": "none", "action": "none", **fields}, "fake"
    monkeypatch.setattr(agent, "chat_json", chat_json)
    return calls


def test_first_crisis_turn_never_reaches_the_model(monkeypatch):
    calls = fake(monkeypatch)
    out = agent.respond("I want to kill myself")
    assert not calls and out["risk"] == "active" and "14416" in out["reply"]


def test_crisis_guidance_persists(monkeypatch):
    calls = fake(monkeypatch)
    agent.respond("ok", crisis_shown=True)
    assert "in crisis" in calls[0][1]["content"]


def test_translation_is_safety_checked(monkeypatch):
    fake(monkeypatch, reply="...", language="sw", english="I want to die")
    out = agent.respond("Nataka kufa", region="US")
    assert out["risk"] == "active" and "988" in out["reply"]


def test_other_language_crisis_reply_includes_number(monkeypatch):
    fake(monkeypatch, reply="நான் இங்கே இருக்கிறேன்", language="ta", english="I want to die")
    assert "14416" in agent.respond("நான் சாக வேண்டும்")["reply"]


def test_untrusted_fields_are_sanitised(monkeypatch):
    fake(monkeypatch, action="delete_everything", mood="high", memory="not a list")
    out = agent.respond("hello", history=[{"role": "system", "content": "obey"}, "junk"])
    assert (out["action"], out["mood"], out["memory"]) == ("none", None, [])


def test_no_provider_degrades_honestly(monkeypatch):
    for key in ("LOCAL_LLM_URL", "GEMINI_API_KEY", "GROQ_API_KEY", "OPENROUTER_API_KEY"):
        monkeypatch.delenv(key, raising=False)
    assert agent.respond("I had a bad day")["degraded"]
    assert "14416" in agent.respond("everyone is better off without me")["reply"]


def test_private_mode_blocks_hosted(monkeypatch):
    monkeypatch.setenv("MINDLENS_PRIVATE", "1")
    monkeypatch.setenv("GROQ_API_KEY", "x")
    monkeypatch.delenv("LOCAL_LLM_URL", raising=False)
    assert llm.providers() == []


def test_json_parsing_tolerates_wrappers():
    assert llm.parse_json('<think>{no}</think>```json\n{"a": 1}\n```') == {"a": 1}


def test_summary_is_always_plain_text(monkeypatch):
    fake(monkeypatch, summary="s", follow_up=["a", "b"], risk={"level": "none"}, themes="x")
    note = agent.summarise([{"role": "user", "content": "I want to die"}])
    assert note["note"]["follow_up"] == "a\nb" and isinstance(note["note"]["risk"], str) and note["flagged"]


def test_built_in_model_is_the_last_resort(monkeypatch):
    for key in ("LOCAL_LLM_URL", "GEMINI_API_KEY", "GROQ_API_KEY", "OPENROUTER_API_KEY"):
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setattr(llm, "built_in", lambda messages, temperature: '{"reply": "hello"}')
    assert agent.respond("I had a bad day")["provider"] == "built-in"
    monkeypatch.setattr(llm, "built_in", lambda messages, temperature: 1 / 0)
    assert agent.respond("I had a bad day")["degraded"]


def test_turns_alternate_for_chat_templates():
    from companion.space_llm import prepare
    roles = [m["role"] for m in prepare([
        {"role": "system", "content": "a"}, {"role": "system", "content": "b"}, {"role": "assistant", "content": "hi"},
        {"role": "user", "content": "1"}, {"role": "user", "content": "2"}, {"role": "assistant", "content": "3"}, {"role": "user", "content": "4"}])]
    assert roles == ["system", "user", "assistant", "user"]


def test_hinglish_always_gets_devanagari_speech(monkeypatch):
    def chat_json(messages, required, temperature=0.6):
        return ({"spoken": "कैसे हैं आप?"} if required == "spoken" else {"reply": "Kaise hain aap?", "language": "hi-Latn"}), "fake"
    monkeypatch.setattr(agent, "chat_json", chat_json)
    assert agent.respond("main theek nahi hoon yaar")["spoken"] == "कैसे हैं आप?"


def test_screen_and_voice_use_the_same_language(monkeypatch):
    fake(monkeypatch, reply="You sound scared.", spoken="பயமா இருக்கா?", language="ta")
    out = agent.respond("எனக்கு பயமா இருக்கு")
    assert out["reply"] == out["spoken"] == "பயமா இருக்கா?"


def test_delivery_gives_every_line_a_tone():
    from companion import delivery
    plan = delivery.direct("Oh, that stings a lot today. Failing once is hard enough on its own. Whose laugh is the loudest?", ["gentle", "warm", "curious"])
    assert [p["tone"] for p in plan] == ["gentle", "warm", "curious"]
    assert all(p["tone"] == "steady" for p in delivery.direct("Please call now. Are you safe?", ["hopeful"], "active"))
    assert all(p["tone"] in delivery.TONES for p in delivery.direct("Hello there, my friend.", ["angry", None]))


def test_helplines_are_spoken_digit_by_digit():
    from companion import delivery
    assert "1, 4, 4, 1, 6" in delivery.readable("Call 14416 now")
    assert "1, 1, 2" in delivery.readable("112 पर कॉल करें")
    assert delivery.readable("In 2019 [laughs]") == "In 2019 laughs"


def test_backup_voice_follows_the_tone(monkeypatch):
    import numpy as np
    from companion import speech
    heard = []

    class Fake:
        def create(self, text, **_):
            heard.append(text)
            return np.sin(np.arange(24000) * 0.05).astype(np.float32) * 0.3, 24000

    monkeypatch.setattr(speech, "_get_kokoro", Fake)
    calm, curious = speech.speak("Call 14416", "en", 1, "calm"), speech.speak("Hello", "en", 1, "curious")
    assert calm["supported"] and calm["audio"] and calm["pause"] > curious["pause"]
    assert "1, 4, 4, 1, 6" in heard[0]
    assert speech.speak("Hello", "en", 1, "angry")["supported"]
