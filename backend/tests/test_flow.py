"""End-to-end checks of the reward loop and trust rules (no PayPal or network needed)."""
import json

from app import store

from .conftest import call, report, setup, visit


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
    for i in range(6):
        token = visit(c, site, camp, agent)
        rep = report(["/shipping"]) | {"goal": f"task {i}"}  # distinct, so the duplicate check doesn't fire
        _, out = call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token, "report": rep})
        results.append(json.loads(out)["accepted"])
    assert results == [True] * 5 + [False]


def test_wallet_requires_agent_key(c):
    _, _, agent = setup(c)
    assert c.get(f"/agents/{agent['id']}/wallet").status_code == 401
    assert c.get(f"/agents/{agent['id']}/wallet", headers={"x-agent-key": agent["api_key"]}).status_code == 200
