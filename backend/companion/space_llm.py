"""An open model on the Space's own GPU, so conversations work without any API key.

Used after the configured providers. Each turn spends a few seconds of the
visitor's daily ZeroGPU quota. Import `spaces` before this module.
"""
import os

MODEL = os.getenv("SPACE_LLM_MODEL", "google/gemma-4-E4B-it")
_tokenizer = None
_model = None


def load():
    """ZeroGPU expects models to be placed on "cuda" while the app starts."""
    global _tokenizer, _model
    import torch
    from transformers import AutoModelForImageTextToText, AutoTokenizer
    _tokenizer = AutoTokenizer.from_pretrained(MODEL)
    _model = AutoModelForImageTextToText.from_pretrained(MODEL, dtype=torch.bfloat16).to("cuda").eval()


def prepare(messages: list[dict]) -> list[dict]:
    """Merge system messages and keep strict turn order, which chat templates require."""
    system = [m["content"] for m in messages if m["role"] == "system"]
    turns = []
    for m in (m for m in messages if m["role"] != "system"):
        if not turns and m["role"] == "assistant":
            system.append(f"You opened the conversation with: {m['content']}")
        elif turns and turns[-1]["role"] == m["role"]:
            turns[-1] = {"role": m["role"], "content": turns[-1]["content"] + "\n" + m["content"]}
        else:
            turns.append(dict(m))
    return [{"role": "system", "content": "\n\n".join(system)}, *turns]


def generate(messages: list[dict], temperature: float) -> str:
    import torch
    inputs = _tokenizer.apply_chat_template(prepare(messages), tokenize=True, return_dict=True, return_tensors="pt",
                                            add_generation_prompt=True, enable_thinking=False).to("cuda")
    sampling = {"do_sample": True, "temperature": temperature, "top_p": 0.95} if temperature else {"do_sample": False}
    with torch.inference_mode():
        output = _model.generate(**inputs, max_new_tokens=700, **sampling)
    return _tokenizer.decode(output[0][inputs["input_ids"].shape[-1]:], skip_special_tokens=True)
