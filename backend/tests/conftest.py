"""Shared fixtures and helpers. One TestClient per run: the MCP session manager starts once per process."""
import json

import pytest
from fastapi.testclient import TestClient

from app import store
from app.main import app

H = {"Accept": "application/json, text/event-stream"}


@pytest.fixture(scope="session")
def _client():
    # The MCP session manager can only start once per process, so share one client.
    with TestClient(app) as client:
        yield client


@pytest.fixture()
def c(_client):
    for d in (store.sites, store.campaigns, store.agents, store.visits, store.reports, store.credits, store.payouts):
        d.clear()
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
