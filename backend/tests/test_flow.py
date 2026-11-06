"""End-to-end checks of the reward loop and trust rules (no PayPal or network needed)."""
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


def test_happy_path_credits_wallet(c):
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent)
    _, out = call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token, "report": report(["/shipping"])})
    assert json.loads(out)["accepted"] is True
    assert store.agents[agent["id"]].wallet_usd == 0.08
    assert store.campaigns[camp["id"]].balance_usd == 7.92


def test_forged_visit_log_rejected(c):
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent, path=None)
    assert c.post("/visits/log", json={"visit_token": token, "path": "/x"}).status_code == 401


def test_made_up_pages_rejected(c):
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent)
    _, out = call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token,
                                         "report": report(["/shipping", "/returns"])})
    assert json.loads(out)["accepted"] is False


def test_bad_agent_key_rejected(c):
    setup(c)
    is_error, _ = call(c, "list_campaigns", {"agent_key": "wrong"})
    assert is_error


def test_one_agent_per_paypal_email(c):
    _, _, agent = setup(c)
    again = c.post("/agents", json={"name": "b", "paypal_email": "USER@example.com"}).json()
    assert again["id"] == agent["id"]


def test_per_campaign_cap(c):
    site, camp, agent = setup(c)
    results = []
    for _ in range(6):
        token = visit(c, site, camp, agent)
        _, out = call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token, "report": report(["/shipping"])})
        results.append(json.loads(out)["accepted"])
    assert results == [True] * 5 + [False]


def test_wallet_requires_agent_key(c):
    _, _, agent = setup(c)
    assert c.get(f"/agents/{agent['id']}/wallet").status_code == 401
    assert c.get(f"/agents/{agent['id']}/wallet", headers={"x-agent-key": agent["api_key"]}).status_code == 200
