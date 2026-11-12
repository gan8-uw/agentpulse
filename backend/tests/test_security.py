"""Regression tests for the 2026-11-08 audit: money races, account takeover, SSRF, input limits."""
import asyncio
import json

import pytest

from app import store
from app.config import settings
from app.models import ReportIn
from app.services import paypal, rewards, visits as visit_svc
from tests.conftest import call, report, setup, visit


def test_parallel_submits_on_one_visit_pay_once(c, monkeypatch):
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent)

    async def slow_judge(data, v):
        await asyncio.sleep(0.05)
        return "passed", 0.9, "ok"
    monkeypatch.setattr(rewards, "judge", slow_judge)

    async def go():
        data = ReportIn(**report(["/shipping"]))
        return await asyncio.gather(*[rewards.submit(token, data) for _ in range(5)])
    paid = [cr for _, cr in asyncio.run(go()) if cr]
    assert len(paid) == 1
    assert store.agents[agent["id"]].wallet_usd == 0.08


def test_judge_rejection_frees_the_visit_for_a_retry(c, monkeypatch):
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent)
    verdicts = iter([("rejected", 0.1, "generic"), ("passed", 0.9, "ok")])

    async def judge(data, v):
        return next(verdicts)
    monkeypatch.setattr(rewards, "judge", judge)
    data = ReportIn(**report(["/shipping"]))
    first, _ = asyncio.run(rewards.submit(token, data))
    second, credit = asyncio.run(rewards.submit(token, data))
    assert not first.accepted and second.accepted and credit


def test_parallel_redeems_pay_once(c, monkeypatch):
    _, _, agent = setup(c)
    store.agents[agent["id"]].wallet_usd = 0.40
    sent = []

    async def slow_payout(email, amt, note, request_id=None):
        await asyncio.sleep(0.05)
        sent.append(amt)
        return {"batch_id": f"B{len(sent)}", "status": "PENDING"}
    monkeypatch.setattr(paypal, "send_payout", slow_payout)

    async def go():
        return await asyncio.gather(*[rewards.redeem(agent["id"]) for _ in range(3)], return_exceptions=True)
    asyncio.run(go())
    assert sent == [0.40]
    assert store.agents[agent["id"]].wallet_usd == 0.0


def test_redeem_passes_an_idempotency_key(c, monkeypatch):
    _, _, agent = setup(c)
    store.agents[agent["id"]].wallet_usd = 0.40
    seen = {}

    async def ok(email, amt, note, request_id=None):
        seen["rid"] = request_id
        return {"batch_id": "B", "status": "PENDING"}
    monkeypatch.setattr(paypal, "send_payout", ok)
    p = asyncio.run(rewards.redeem(agent["id"]))
    assert seen["rid"] == p.id


def test_money_changes_are_saved_immediately(c, monkeypatch):
    site, camp, agent = setup(c)
    saves = []
    monkeypatch.setattr(rewards, "persist", lambda: saves.append(1))
    token = visit(c, site, camp, agent)
    call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token, "report": report(["/shipping"])})
    assert saves


def test_signup_with_a_known_email_does_not_return_the_key(c):
    _, _, victim = setup(c)
    err, out = call(c, "signup", {"name": "attacker", "paypal_email": "USER@example.com"})
    assert not err
    assert victim["api_key"] not in out and json.loads(out)["created"] is False


def test_unfunded_campaign_cannot_start_a_visit(c):
    site = c.post("/sites", json={"url": "https://s.example", "owner_email": "o@x.com"}).json()
    camp = c.post("/campaigns", json={"site_id": site["id"]}).json()
    agent = c.post("/agents", json={"name": "a", "paypal_email": "a@x.com"}).json()
    err, out = call(c, "start_visit", {"agent_key": agent["api_key"], "campaign_id": camp["id"]})
    assert err and "not funded" in out


@pytest.mark.parametrize("url", ["http://169.254.169.254", "https://10.0.0.1", "http://shop.example",
                                 "https://localhost:8000", "https://api.railway.internal", "https://u:p@x.example",
                                 "ftp://x.example", "https://[::1]"])
def test_site_url_must_be_public_https(c, url):
    r = c.post("/sites", json={"url": url, "owner_email": "o@x.com"})
    assert r.status_code == 400, url


def test_site_url_is_stored_as_origin(c):
    r = c.post("/sites", json={"url": "Shop.Example.com/some/path?x=1", "owner_email": "o@x.com"})
    assert r.json()["url"] == "https://shop.example.com"


def test_private_urls_allowed_only_when_configured(c, monkeypatch):
    monkeypatch.setattr(settings, "allow_private_urls", True)
    assert c.post("/sites", json={"url": "http://localhost:3001", "owner_email": "o@x.com"}).status_code == 200


def test_private_address_resolution_is_refused():
    with pytest.raises(ValueError):
        visit_svc.assert_public_host("127.0.0.1")
    with pytest.raises(ValueError):
        visit_svc.assert_public_host("169.254.169.254")


def test_same_host_checks_the_port():
    assert visit_svc.same_host("https://a.example/x", "https://a.example")
    assert not visit_svc.same_host("https://a.example:6379/", "https://a.example")
    assert not visit_svc.same_host("https://evil.example/", "https://a.example")


def test_same_host_ignores_www():
    assert visit_svc.same_host("https://www.a.example/", "https://a.example")
    assert visit_svc.same_host("https://a.example/", "https://www.a.example")
    assert not visit_svc.same_host("https://www.evil.example/", "https://a.example")
    assert not visit_svc.same_host("https://www.a.example:6379/", "https://a.example")


@pytest.mark.parametrize("body", [{"budget_usd": -5}, {"reward_usd": -1}, {"reward_usd": 0}, {"budget_usd": 0},
                                  {"budget_usd": 10.005}, {"budget_usd": 1, "reward_usd": 0.9}, {"tasks": [""]}])
def test_campaign_amounts_are_validated(c, body):
    site = c.post("/sites", json={"url": "https://s.example", "owner_email": "o@x.com"}).json()
    r = c.post("/campaigns", json={"site_id": site["id"], **body})
    assert r.status_code in (400, 422), body


@pytest.mark.parametrize("field,value", [("goal", "x" * 301), ("notes", "x" * 1001),
                                         ("missing_or_unclear", ["x"] * 21), ("data_extracted", {"k": "x" * 5000})])
def test_report_fields_are_bounded(c, field, value):
    site, camp, agent = setup(c)
    token = visit(c, site, camp, agent)
    err, _ = call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token,
                                         "report": report(["/shipping"]) | {field: value}})
    assert err
    assert store.agents[agent["id"]].wallet_usd == 0


def test_domain_filter_is_an_exact_hostname(c):
    _, camp, agent = setup(c)  # https://store.example
    with pytest.raises(IndexError):  # an empty list comes back as no content blocks
        call(c, "list_campaigns", {"agent_key": agent["api_key"], "domain": "e"})
    _, exact = call(c, "list_campaigns", {"agent_key": agent["api_key"], "domain": "https://www.store.example/x"})
    assert json.loads(exact)["campaign_id"] == camp["id"]


def test_rate_limit_uses_the_last_forwarded_hop(c, monkeypatch):
    monkeypatch.setattr(settings, "rate_signup_per_min", 2)
    codes = [c.post("/sites", json={"url": f"https://s{i}.example", "owner_email": "o@x.com"},
                    headers={"x-forwarded-for": f"9.9.9.{i}, 1.2.3.4"}).status_code for i in range(3)]
    assert codes == [200, 200, 429]  # spoofed first hop doesn't reset the limit


def test_expired_unreported_visits_are_pruned(c):
    from datetime import datetime, timedelta, timezone
    site, camp, agent = setup(c)
    old = visit(c, site, camp, agent)
    live = visit(c, site, camp, agent)
    store.visits[old].expires_at = datetime.now(timezone.utc) - timedelta(hours=3)
    assert visit_svc.prune(store.visits) == 1
    assert old not in store.visits and live in store.visits
