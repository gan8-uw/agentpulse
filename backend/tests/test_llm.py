"""Provider order and fallback, with HTTP stubbed out."""
import asyncio

import pytest

from app.config import settings
from app.services import llm


@pytest.fixture()
def keys(monkeypatch):
    monkeypatch.setattr(settings, "openrouter_api_key", "or-key")
    monkeypatch.setattr(settings, "nvidia_api_key", "nvapi-key")


def test_order_follows_llm_provider(keys, monkeypatch):
    monkeypatch.setattr(settings, "llm_provider", "nim")
    assert [p.name for p in llm.providers()] == ["nim", "openrouter"]
    monkeypatch.setattr(settings, "llm_provider", "openrouter")
    assert [p.name for p in llm.providers()] == ["openrouter", "nim"]


def test_falls_back_when_primary_fails(keys, monkeypatch):
    monkeypatch.setattr(settings, "llm_provider", "openrouter")
    tried = []

    async def fake(p, *a, **k):
        tried.append(p.name)
        if p.name == "openrouter":
            raise RuntimeError("down")
        return "ok from nim"

    monkeypatch.setattr(llm, "_call", fake)
    assert asyncio.run(llm.chat("hi")) == "ok from nim"
    assert tried == ["openrouter", "nim"]


def test_no_keys_raises(monkeypatch):
    monkeypatch.setattr(settings, "openrouter_api_key", "")
    monkeypatch.setattr(settings, "nvidia_api_key", "")
    with pytest.raises(RuntimeError):
        asyncio.run(llm.chat("hi"))
