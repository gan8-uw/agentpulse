"""Shared fixtures and helpers. One TestClient per run: the MCP session manager starts once per process."""
import json

import pytest

from app.config import settings

# Blank before the app starts. backend/.env may hold a real DATABASE_URL, and the
# session client must not open that connection.
settings.database_url = ""

from fastapi.testclient import TestClient

from app import store
from app.services import insights, ratelimit
from app.main import app

H = {"Accept": "application/json, text/event-stream"}


@pytest.fixture(scope="session")
def _client():
    # The MCP session manager can only start once per process, so share one client.
    settings.database_url = ""
    with TestClient(app) as client:
        yield client


@pytest.fixture()
def c(_client):
    store.clear()
    ratelimit.reset()
    insights._cache.clear()
    insights._running.clear()
    return _client


def call(c, name, args):
    r = c.post("/mcp/", json={"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                              "params": {"name": name, "arguments": args}}, headers=H)
    res = json.loads(r.text.split("data: ")[-1])["result"]
    return res.get("isError", False), res["content"][0]["text"]


def setup(c):
    site = c.post("/sites", json={"url": "https://store.example", "owner_email": "o@example.com"}).json()
    camp = c.post("/campaigns", json={"site_id": site["id"], "tasks": ["find returns policy"]}).json()
    store.campaigns[camp["id"]].status = "active"   # stands in for PayPal capture
    store.campaigns[camp["id"]].balance_usd = 8.0
    agent = c.post("/agents", json={"name": "a", "paypal_email": "user@example.com"}).json()
    return site, camp, agent


def report(pages):
    return {"goal": "find returns policy", "pages_visited": pages, "data_extracted": {},
            "missing_or_unclear": ["returns policy"], "outcome": "fail"}


def visit(c, site, camp, agent, path="/shipping"):
    _, out = call(c, "start_visit", {"agent_key": agent["api_key"], "campaign_id": camp["id"]})
    token = json.loads(out)["visit_token"]
    if path:
        r = c.post("/visits/log", json={"visit_token": token, "path": path},
                   headers={"x-agentpulse-site-key": site["api_key"]})
        assert r.status_code == 200
    return token


@pytest.fixture(autouse=True)
def _no_real_keys(monkeypatch):
    """Tests never call real PayPal or LLMs, even if backend/.env has keys. Tests opt in by setting keys themselves."""
    for k in ("openrouter_api_key", "nvidia_api_key", "paypal_client_id", "paypal_client_secret", "database_url"):
        monkeypatch.setattr(settings, k, "")
