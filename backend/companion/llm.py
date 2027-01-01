"""One interface over several free, OpenAI-compatible chat providers.

Providers are tried in order until one answers. With MINDLENS_PRIVATE=1 only a
self-hosted model is used, because free hosted tiers may train on what they receive.
"""
import json
import os
import re

import httpx


class LLMUnavailable(RuntimeError):
    pass


# Set by app.py when this deployment can run its own model: fn(messages, temperature) -> str
built_in = None


def private_mode() -> bool:
    return os.getenv("MINDLENS_PRIVATE", "").lower() in ("1", "true", "yes")


def providers() -> list[dict]:
    found = []
    local = os.getenv("LOCAL_LLM_URL")  # e.g. http://localhost:11434/v1 for Ollama
    if local:
        found.append({"name": "local", "url": local, "key": os.getenv("LOCAL_LLM_KEY", "local"),
                      "model": os.getenv("LOCAL_LLM_MODEL", "qwen3:8b"), "timeout": 120})
    if private_mode():
        return found
    hosted = [
        ("gemini", "https://generativelanguage.googleapis.com/v1beta/openai", "GEMINI_API_KEY", "GEMINI_MODEL", "gemini-3.8-flash"),
        ("groq", "https://api.groq.com/openai/v1", "GROQ_API_KEY", "GROQ_MODEL",
         "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b"),
        ("openrouter", "https://openrouter.ai/api/v1", "OPENROUTER_API_KEY", "OPENROUTER_MODEL", ""),
    ]
    for name, url, key_var, model_var, default in hosted:
        key, model = os.getenv(key_var), os.getenv(model_var, default)
        # Several models can be listed. Each has its own limits, so the next one covers a busy minute.
        for one in filter(None, (m.strip() for m in (model or "").split(","))) if key else ():
            found.append({"name": name, "url": url, "key": key, "model": one, "timeout": 30})
    return found


def parse_json(text: str) -> dict:
    """Accept bare JSON, fenced JSON, or JSON surrounded by reasoning text."""
    text = re.sub(r"<think>.*?</think>", "", text or "", flags=re.S).strip()
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("no JSON object in model output")
    data = json.loads(text[start:end + 1], strict=False)
    if not isinstance(data, dict):
        raise ValueError("model output is not an object")
    return data


def chat_json(messages: list[dict], required: str, temperature: float = 0.6) -> tuple[dict, str]:
    """Return (parsed object, provider name). `required` must be a non-empty string field."""
    errors = []
    for p in providers():
        try:
            response = httpx.post(
                f"{p['url'].rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {p['key']}"},
                json={"model": p["model"], "messages": messages, "temperature": temperature,
                      "response_format": {"type": "json_object"}},
                timeout=p["timeout"],
            )
            response.raise_for_status()
            data = parse_json(response.json()["choices"][0]["message"]["content"])
            if not str(data.get(required) or "").strip():
                raise ValueError(f"missing '{required}'")
            return data, p["name"]
        except httpx.HTTPStatusError as error:
            errors.append(f"{p['name']}: HTTP {error.response.status_code}")
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as error:
            errors.append(f"{p['name']}: {type(error).__name__}")
    if built_in:
        try:
            data = parse_json(built_in(messages, temperature))
            if str(data.get(required) or "").strip():
                return data, "built-in"
            errors.append(f"built-in: missing '{required}'")
        except Exception as error:  # includes an exhausted GPU quota
            errors.append(f"built-in: {type(error).__name__}")
    # Provider names and error types only. Never log what the person said.
    print("LLM unavailable:", "; ".join(errors) or "no provider configured")
    raise LLMUnavailable("; ".join(errors) or "no provider configured")
