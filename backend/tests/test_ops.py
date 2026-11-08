"""Rate limits, state snapshot and health."""
import json

from app import store
from app.config import settings

from .conftest import call, report, setup, visit


def test_mcp_rate_limit(c, monkeypatch):
    monkeypatch.setattr(settings, "rate_mcp_per_min", 3)
    _, _, agent = setup(c)
    results = [call(c, "list_campaigns", {"agent_key": agent["api_key"]})[0] for _ in range(4)]
    assert results == [False, False, False, True]  # isError on the 4th


def test_visit_log_rate_limit(c, monkeypatch):
    monkeypatch.setattr(settings, "rate_visits_per_min", 2)
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent, path=None)
    h = {"x-agentpulse-site-key": site["api_key"]}
    codes = [c.post("/visits/log", json={"visit_token": token, "path": f"/p{i}"}, headers=h).status_code for i in range(3)]
    assert codes == [200, 200, 429]


def test_signup_rate_limit(c, monkeypatch):
    monkeypatch.setattr(settings, "rate_signup_per_min", 2)
    codes = [c.post("/sites", json={"url": f"https://s{i}.example", "owner_email": "o@example.com"}).status_code
             for i in range(3)]
    assert codes == [200, 200, 429]


def test_state_round_trip(c, tmp_path):
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent)
    _, out = call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token, "report": report(["/shipping"])})
    assert json.loads(out)["accepted"]
    path = tmp_path / "state.json"
    store.save(str(path))
    before = store.dump()
    store.clear()
    assert store.load(str(path)) is True
    assert store.dump() == before
    assert store.agents[agent["id"]].wallet_usd == 0.08


def test_health_has_no_secrets(c, monkeypatch):
    monkeypatch.setattr(settings, "paypal_client_secret", "super-secret-value")
    body = c.get("/health").text
    assert "super-secret-value" not in body
    assert json.loads(body)["paypal"]["env"] == "sandbox"


def test_mcp_path_without_slash_does_not_redirect(c):
    H = {"Accept": "application/json, text/event-stream"}
    for path in ("/mcp", "/mcp/"):
        r = c.post(path, json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"}, headers=H, follow_redirects=False)
        assert r.status_code == 200, (path, r.status_code)
