"""All AI calls go through here. Providers: OpenRouter and NVIDIA NIM (both OpenAI-compatible).

LLM_PROVIDER picks the primary. If it fails (or has no key) and the other provider has a key, we fall back to it.
"""
import logging
import re
from dataclasses import dataclass

import httpx

from ..config import settings

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class Provider:
    name: str
    url: str
    key: str
    model: str
    supports_json_mode: bool
    smart_model: str = ""
    extra: dict | None = None  # provider-specific body fields


def providers() -> list[Provider]:
    all_ = {
        "openrouter": Provider("openrouter", "https://openrouter.ai/api/v1/chat/completions",
                               settings.openrouter_api_key, settings.openrouter_model, True,
                               settings.openrouter_model_smart or settings.openrouter_model),
        # NIM: reasoning off, so replies are fast and land in `content`
        "nim": Provider("nim", "https://integrate.api.nvidia.com/v1/chat/completions",
                        settings.nvidia_api_key, settings.nvidia_model, False, settings.nvidia_model_smart,
                        {"chat_template_kwargs": {"thinking": False}}),
    }
    primary = settings.llm_provider if settings.llm_provider in all_ else "openrouter"
    order = [all_[primary]] + [p for n, p in all_.items() if n != primary]
    return [p for p in order if p.key]


async def _call(p: Provider, prompt: str, model: str | None, max_tokens: int, json_mode: bool,
                smart: bool = False) -> str:
    body: dict = {
        **(p.extra or {}),
        "model": model or (p.smart_model if smart and p.smart_model else p.model),
        "max_tokens": max_tokens,
        "messages": [{"role": "user", "content": prompt}],
    }
    if json_mode and p.supports_json_mode:
        body["response_format"] = {"type": "json_object"}
    elif json_mode:
        body["messages"][0]["content"] += "\n\nRespond with JSON only, no prose or code fences."
    headers = {"Authorization": f"Bearer {p.key}"}
    if p.name == "openrouter":
        headers["X-Title"] = "AgentPulse"
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(p.url, json=body, headers=headers)
        r.raise_for_status()
        text = (r.json()["choices"][0]["message"].get("content") or "").strip()
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()  # some models inline their reasoning
    if json_mode and text.startswith("```"):
        text = text.strip("`").removeprefix("json").strip()
    if not text:
        raise RuntimeError(f"{p.name} returned an empty reply")
    return text


async def chat(prompt: str, *, model: str | None = None, max_tokens: int = 800, json_mode: bool = False,
               smart: bool = False) -> str:
    """Send one prompt; returns the text reply.

    smart=False uses each provider's fast model (judge); smart=True its smart model (insights).
    `model` overrides only the first provider tried.
    """
    ps = providers()
    if not ps:
        raise RuntimeError("no LLM key set (OPENROUTER_API_KEY or NVIDIA_API_KEY)")
    last: Exception | None = None
    for i, p in enumerate(ps):
        try:
            return await _call(p, prompt, model if i == 0 else None, max_tokens, json_mode, smart)
        except Exception as e:  # network, 4xx/5xx, bad payload
            log.warning("LLM provider %s failed: %s", p.name, e)
            last = e
    raise RuntimeError(f"all LLM providers failed: {last}")
