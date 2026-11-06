"""All AI calls go through OpenRouter (OpenAI-compatible chat completions)."""
import httpx

from ..config import settings

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


async def chat(prompt: str, *, model: str | None = None, max_tokens: int = 800, json_mode: bool = False) -> str:
    if not settings.openrouter_api_key:
        raise RuntimeError("OPENROUTER_API_KEY not set")
    body: dict = {
        "model": model or settings.openrouter_model,
        "max_tokens": max_tokens,
        "messages": [{"role": "user", "content": prompt}],
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(
            OPENROUTER_URL,
            json=body,
            headers={
                "Authorization": f"Bearer {settings.openrouter_api_key}",
                "X-Title": "AgentPulse",
            },
        )
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]
