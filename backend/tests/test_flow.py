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


def test_one_agent_per_paypal_email_and_no_key_on_repeat(c):
    _, _, agent = setup(c)
    again = c.post("/agents", json={"name": "b", "paypal_email": "USER@example.com"})
    assert again.status_code == 409
    assert agent["api_key"] not in again.text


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


def test_agent_key_from_connector_url(c):
    site, camp, agent = setup(c)
    H2 = {"Accept": "application/json, text/event-stream"}
    r = c.post(f"/mcp/?key={agent['api_key']}", json={"jsonrpc": "2.0", "id": 1, "method": "tools/call",
               "params": {"name": "list_campaigns", "arguments": {}}}, headers=H2)
    res = json.loads(r.text.split("data: ")[-1])["result"]
    assert not res.get("isError"), res
    assert json.loads(res["content"][0]["text"])["campaign_id"] == camp["id"]


def test_signup_then_use_the_new_key(c):
    _, camp, _ = setup(c)
    is_error, text = call(c, "signup", {"name": "End User", "paypal_email": "new-user@example.com"})
    assert not is_error, text
    out = json.loads(text)
    assert out["created"] is True
    assert out["paypal_email"] == "new-user@example.com"
    assert f"key={out['api_key']}" in out["mcp_url"]
    is_error, listed = call(c, "list_campaigns", {"agent_key": out["api_key"]})
    assert not is_error
    assert json.loads(listed)["campaign_id"] == camp["id"]


def test_signup_same_paypal_email_returns_the_same_wallet(c):
    _, text = call(c, "signup", {"name": "A", "paypal_email": "Same@example.com"})
    _, again = call(c, "signup", {"name": "B", "paypal_email": "same@example.com"})
    first, second = json.loads(text), json.loads(again)
    assert first["id"] == second["id"]
    assert second["created"] is False
    assert "api_key" not in second and first["api_key"] not in again  # knowing an email must not reveal the key


def test_signup_rejects_a_bad_email(c):
    is_error, text = call(c, "signup", {"name": "A", "paypal_email": "not-an-email"})
    assert is_error and "paypal_email" in text


def test_no_key_anywhere_is_an_error(c):
    setup(c)
    is_error, text = call(c, "list_campaigns", {})
    assert is_error and "no agent key" in text


def test_tool_schema_hides_ctx_and_key_is_optional(c):
    H2 = {"Accept": "application/json, text/event-stream"}
    r = c.post("/mcp/", json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"}, headers=H2)
    tools = {t["name"]: t for t in json.loads(r.text.split("data: ")[-1])["result"]["tools"]}
    for t in tools.values():
        assert "ctx" not in t["inputSchema"]["properties"]
        assert "agent_key" not in t["inputSchema"].get("required", [])
