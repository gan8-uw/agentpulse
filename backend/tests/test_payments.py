"""Campaign funding checks, dev funding, redeem and payout refresh (PayPal mocked)."""
import pytest

from app import store
from app.config import settings
from app.services import paypal

from .conftest import call, setup


def capture_response(cid, value="10.00", currency="USD", status="COMPLETED"):
    return {"status": status, "purchase_units": [{"reference_id": cid, "payments": {"captures": [
        {"id": "CAP-1", "status": status, "amount": {"currency_code": currency, "value": value}}]}}]}


@pytest.fixture()
def draft(c):
    site = c.post("/sites", json={"url": "https://store.example", "owner_email": "o@example.com"}).json()
    camp = c.post("/campaigns", json={"site_id": site["id"]}).json()
    return camp


@pytest.fixture()
def paypal_mock(monkeypatch):
    calls = {}

    async def create_order(amount, ref):
        calls["order"] = ref
        return "ORDER-1"

    async def capture_order(order_id):
        return calls.get("capture_response")

    monkeypatch.setattr(paypal, "create_order", create_order)
    monkeypatch.setattr(paypal, "capture_order", capture_order)
    return calls


def test_capture_happy_path(c, draft, paypal_mock):
    c.post(f"/campaigns/{draft['id']}/paypal/order")
    paypal_mock["capture_response"] = capture_response(draft["id"])
    r = c.post(f"/campaigns/{draft['id']}/paypal/capture", json={"order_id": "ORDER-1"}).json()
    assert r["status"] == "active" and r["balance_usd"] == 8.0 and r["paypal_capture_id"] == "CAP-1"


def test_capture_wrong_order_id(c, draft, paypal_mock):
    c.post(f"/campaigns/{draft['id']}/paypal/order")
    paypal_mock["capture_response"] = capture_response(draft["id"])
    assert c.post(f"/campaigns/{draft['id']}/paypal/capture", json={"order_id": "SOMEONE-ELSES"}).status_code == 409


def test_capture_wrong_amount(c, draft, paypal_mock):
    c.post(f"/campaigns/{draft['id']}/paypal/order")
    paypal_mock["capture_response"] = capture_response(draft["id"], value="0.01")
    assert c.post(f"/campaigns/{draft['id']}/paypal/capture", json={"order_id": "ORDER-1"}).status_code == 409
    assert store.campaigns[draft["id"]].status == "draft"


def test_capture_wrong_reference(c, draft, paypal_mock):
    c.post(f"/campaigns/{draft['id']}/paypal/order")
    paypal_mock["capture_response"] = capture_response("other-campaign")
    assert c.post(f"/campaigns/{draft['id']}/paypal/capture", json={"order_id": "ORDER-1"}).status_code == 409


def test_double_capture(c, draft, paypal_mock):
    c.post(f"/campaigns/{draft['id']}/paypal/order")
    paypal_mock["capture_response"] = capture_response(draft["id"])
    c.post(f"/campaigns/{draft['id']}/paypal/capture", json={"order_id": "ORDER-1"})
    assert c.post(f"/campaigns/{draft['id']}/paypal/capture", json={"order_id": "ORDER-1"}).status_code == 409
    assert store.campaigns[draft["id"]].balance_usd == 8.0


def test_dev_fund_only_in_dev_mode(c, draft):
    # main.py includes /dev only when DEV_MODE=1 at startup; the test app starts with it off.
    assert settings.dev_mode is False
    assert c.post(f"/dev/fund/{draft['id']}").status_code == 404


def _rich_agent(c):
    site, camp, agent = setup(c)
    store.agents[agent["id"]].wallet_usd = 0.56
    return agent


def test_redeem_success_zeroes_wallet(c, monkeypatch):
    agent = _rich_agent(c)

    async def ok(email, amount, note, request_id=None):
        return {"batch_id": "B-1", "status": "PENDING"}

    monkeypatch.setattr(paypal, "send_payout", ok)
    r = c.post(f"/agents/{agent['id']}/redeem", headers={"x-agent-key": agent["api_key"]}).json()
    assert r["amount_usd"] == 0.56 and r["batch_id"] == "B-1"
    assert store.agents[agent["id"]].wallet_usd == 0.0

    async def status(batch_id):
        return "SUCCESS"

    monkeypatch.setattr(paypal, "get_payout_batch", status)
    r = c.post(f"/agents/{agent['id']}/payouts/{r['id']}/refresh", headers={"x-agent-key": agent["api_key"]}).json()
    assert r["status"] == "SUCCESS"


def test_redeem_failure_keeps_wallet(c, monkeypatch):
    agent = _rich_agent(c)

    async def boom(email, amount, note, request_id=None):
        raise RuntimeError("paypal down")

    monkeypatch.setattr(paypal, "send_payout", boom)
    r = c.post(f"/agents/{agent['id']}/redeem", headers={"x-agent-key": agent["api_key"]}).json()
    assert r["status"].startswith("ERROR")
    assert store.agents[agent["id"]].wallet_usd == 0.56


def test_redeem_below_minimum(c):
    _, _, agent = setup(c)
    assert c.post(f"/agents/{agent['id']}/redeem", headers={"x-agent-key": agent["api_key"]}).status_code == 400


def test_region_is_coarse_only(c):
    import json
    site, camp, agent = setup(c)
    _, out = call(c, "start_visit", {"agent_key": agent["api_key"], "campaign_id": camp["id"]})
    token = json.loads(out)["visit_token"]
    h = {"x-agentpulse-site-key": site["api_key"]}
    c.post("/visits/log", json={"visit_token": token, "path": "/", "region": "192.168.1.1"}, headers=h)
    assert store.visits[token].region is None
    c.post("/visits/log", json={"visit_token": token, "path": "/", "region": "us-ca"}, headers=h)
    assert store.visits[token].region == "US-CA"


def test_paypal_business_error_is_402_with_debug_id(c, draft, monkeypatch):
    async def create_order(amount, ref):
        return "ORDER-1"

    async def not_approved(order_id):
        raise paypal.PayPalError(422, "UNPROCESSABLE_ENTITY", "ORDER_NOT_APPROVED", "not approved", "dbg123")

    monkeypatch.setattr(paypal, "create_order", create_order)
    monkeypatch.setattr(paypal, "capture_order", not_approved)
    c.post(f"/campaigns/{draft['id']}/paypal/order")
    r = c.post(f"/campaigns/{draft['id']}/paypal/capture", json={"order_id": "ORDER-1"})
    assert r.status_code == 402
    assert r.json()["paypal"]["issue"] == "ORDER_NOT_APPROVED" and r.json()["paypal"]["debug_id"] == "dbg123"
    assert store.campaigns[draft["id"]].status == "draft"


def test_paypal_outage_is_502(c, draft, monkeypatch):
    async def down(amount, ref):
        raise paypal.PayPalError(503, "SERVICE_UNAVAILABLE", "", "down", None)

    monkeypatch.setattr(paypal, "create_order", down)
    assert c.post(f"/campaigns/{draft['id']}/paypal/order").status_code == 502


def test_min_redeem_is_reachable_from_one_campaign():
    from app.services.rewards import MAX_REPORTS_PER_AGENT_PER_CAMPAIGN
    assert settings.min_redeem_usd <= MAX_REPORTS_PER_AGENT_PER_CAMPAIGN * 0.08
