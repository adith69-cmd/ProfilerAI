"""Fine-tuned Qwen2.5-1.5B inference.

Backends:
  - hf: HuggingFace Inference API (serverless; does NOT serve PEFT adapters)
  - local: transformers + peft on CPU/GPU (works, slower)

Set PROFILERAI_LLM_BACKEND=local or =hf in .env.
"""
from __future__ import annotations

import os
from typing import Literal

REPO_ID = "Adith69/profilerai-x-qwen2.5-1.5b-qlora-v2"
BASE_MODEL_ID = "Qwen/Qwen2.5-1.5B-Instruct"

SYSTEM_PROMPT = (
    "You are an interview coach. Given a candidate profile and reference "
    "Q/A pairs, generate 10 fresh interview questions that probe the "
    "candidate's depth in the listed skills. Do not repeat reference "
    "questions verbatim. Number each question 1. through 10."
)


def _format_user(profile: dict, references: list[dict]) -> str:
    skills = ", ".join(profile.get("skills", []))
    lines = [
        "CANDIDATE PROFILE:",
        f"- Role: {profile.get('role', 'Software Engineer')}",
        f"- Years of experience: {profile.get('years', 3)}",
        f"- Skills: {skills}",
        "",
        "REFERENCE Q/A PAIRS:",
    ]
    for i, r in enumerate(references, 1):
        lines.append(f"{i}. Q: {r['question']}")
        lines.append(f"   A: {r['answer']}")
    return "\n".join(lines)


# ---------------------------------------------------------------- HF backend

def _call_hf_api(profile: dict, references: list[dict]) -> str:
    from huggingface_hub import InferenceClient
    token = os.environ.get("HF_TOKEN")
    if not token:
        raise RuntimeError("HF_TOKEN env var required for hf backend")
    client = InferenceClient(model=REPO_ID, token=token)
    response = client.chat_completion(
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": _format_user(profile, references)},
        ],
        max_tokens=600,
        temperature=0.7,
    )
    return response.choices[0].message.content


# ------------------------------------------------------------- local backend

_LOCAL = {"model": None, "tok": None}


def _load_local():
    if _LOCAL["model"] is not None:
        return _LOCAL["model"], _LOCAL["tok"]

    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer
    from peft import PeftModel

    print(f"[local_llm] loading base model: {BASE_MODEL_ID}")
    tok = AutoTokenizer.from_pretrained(BASE_MODEL_ID)
    base = AutoModelForCausalLM.from_pretrained(
        BASE_MODEL_ID,
        dtype=torch.float32,
        device_map="auto" if torch.cuda.is_available() else None,
        low_cpu_mem_usage=True,
    )

    print(f"[local_llm] loading adapter: {REPO_ID}")
    model = PeftModel.from_pretrained(base, REPO_ID)
    model.eval()

    _LOCAL["model"], _LOCAL["tok"] = model, tok
    print("[local_llm] model ready")
    return model, tok


def _call_local(profile: dict, references: list[dict]) -> str:
    import torch

    model, tok = _load_local()
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": _format_user(profile, references)},
    ]

    # transformers >= 5.0: apply_chat_template returns a BatchEncoding when
    # return_dict=True. We need both input_ids and attention_mask.
    enc = tok.apply_chat_template(
        messages,
        tokenize=True,
        add_generation_prompt=True,
        return_tensors="pt",
        return_dict=True,
    )
    input_ids = enc["input_ids"]
    attention_mask = enc["attention_mask"]

    if torch.cuda.is_available():
        input_ids = input_ids.to("cuda")
        attention_mask = attention_mask.to("cuda")

    with torch.no_grad():
        out = model.generate(
            input_ids=input_ids,
            attention_mask=attention_mask,
            max_new_tokens=600,
            temperature=0.7,
            do_sample=True,
            pad_token_id=tok.eos_token_id,
        )

    generated = out[0][input_ids.shape[1]:]
    return tok.decode(generated, skip_special_tokens=True)


# ---------------------------------------------------------------- dispatcher

def generate_questions_v2(
    profile: dict,
    references: list[dict],
    backend: Literal["hf", "local"] | None = None,
) -> str:
    backend = backend or os.environ.get("PROFILERAI_LLM_BACKEND", "local")
    if backend == "local":
        return _call_local(profile, references)
    return _call_hf_api(profile, references)