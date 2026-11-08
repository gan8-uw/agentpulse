"""Log in with PayPal for companies, and owner-scoped sites and campaigns (PayPal mocked)."""
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlparse

import pytest

from app import store
from app.config import settings
from app.routers import auth
from app.services import paypal


@pytest.fixture()
def paypal_login(monkeypatch):
    monkeypatch.setattr(settings, "paypal_client_id", "cid")
    monkeypatch.setattr(settings, "paypal_client_secret", "sec")
    monkeypatch.setattr(settings, "dashboard_url", "https://dash.example")
    users = {"code-a": {"user_id": "PP-A", "email": "a@biz.example", "name": "A Co"},
             "code-b": {"user_id": "PP-B", "email": "b@biz.example", "name": "B Co"}}

    async def fake(code):
        if code not in users:
            raise paypal.PayPalError(400, "invalid_grant", "", "bad code", "dbg")
        return users[code]
    monkeypatch.setattr(paypal, "login_userinfo", fake)
    auth._states.clear()


def login(c, code="code-a") -> str:
    r = c.get("/auth/paypal/start", follow_redirects=False)
    assert r.status_code == 307
    q = parse_qs(urlparse(r.headers["location"]).query)
    assert q["client_id"] == ["cid"] and "openid" in q["scope"][0]
    assert q["redirect_uri"][0].endswith("/auth/paypal/callback")
    r = c.get("/auth/paypal/callback", params={"code": code, "state": q["state"][0]}, follow_redirects=False)
    loc = r.headers["location"]
    assert r.status_code == 303 and loc.startswith("https://dash.example/login/callback#session=")
    return loc.split("#session=")[1]


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_login_creates_company_and_session(c, paypal_login):
    token = login(c)
    me = c.get("/me", headers=bearer(token)).json()
    assert me["email"] == "a@biz.example" and "paypal_user_id" not in me
    assert token not in str(store.dump())  # only the hash is stored
    assert len(store.sessions) == 1


def test_same_paypal_account_is_the_same_company(c, paypal_login):
    login(c)
    login(c)
    assert len(store.companies) == 1


def test_callback_rejects_unknown_or_reused_state(c, paypal_login):
    r = c.get("/auth/paypal/callback", params={"code": "code-a", "state": "forged"}, follow_redirects=False)
    assert r.headers["location"].endswith("#error=login_expired")
    start = c.get("/auth/paypal/start", follow_redirects=False)
    state = parse_qs(urlparse(start.headers["location"]).query)["state"][0]
    c.get("/auth/paypal/callback", params={"code": "code-a", "state": state}, follow_redirects=False)
    again = c.get("/auth/paypal/callback", params={"code": "code-a", "state": state}, follow_redirects=False)
    assert again.headers["location"].endswith("#error=login_expired")


def test_paypal_failure_and_cancel_go_back_with_an_error(c, paypal_login):
    for params, err in [({"code": "bad"}, "paypal_login_failed"), ({"error": "access_denied"}, "cancelled")]:
        start = c.get("/auth/paypal/start", follow_redirects=False)
        state = parse_qs(urlparse(start.headers["location"]).query)["state"][0]
        r = c.get("/auth/paypal/callback", params={**params, "state": state}, follow_redirects=False)
        assert r.headers["location"].endswith(f"#error={err}")
    assert not store.sessions


def test_start_needs_paypal_configured(c):
    assert c.get("/auth/paypal/start", follow_redirects=False).status_code == 503


def test_me_needs_a_valid_session(c, paypal_login):
    assert c.get("/me").status_code == 401
    assert c.get("/me", headers=bearer("nope")).status_code == 401
    token = login(c)
    for s in store.sessions.values():
        s.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    assert c.get("/me", headers=bearer(token)).status_code == 401


def test_logout_ends_the_session(c, paypal_login):
    token = login(c)
    assert c.post("/auth/logout", headers=bearer(token)).status_code == 200
    assert c.get("/me", headers=bearer(token)).status_code == 401


def test_owned_site_is_private_to_its_company(c, paypal_login):
    a, b = login(c, "code-a"), login(c, "code-b")
    site = c.post("/sites", json={"url": "https://a.example"}, headers=bearer(a)).json()
    assert site["owner_company_id"] and site["api_key"]
    assert store.sites[site["id"]].owner_email == "a@biz.example"
    camp = c.post("/campaigns", json={"site_id": site["id"]}, headers=bearer(a)).json()

    assert c.get(f"/sites/{site['id']}").status_code == 401
    assert c.get(f"/sites/{site['id']}", headers=bearer(b)).status_code == 403
    assert c.get(f"/sites/{site['id']}", headers=bearer(a)).status_code == 200
    assert c.post("/campaigns", json={"site_id": site["id"]}, headers=bearer(b)).status_code == 403
    for path in (f"/campaigns/{camp['id']}/reports", f"/campaigns/{camp['id']}/insights"):
        assert c.get(path).status_code == 401 and c.get(path, headers=bearer(b)).status_code == 403
        assert c.get(path, headers=bearer(a)).status_code == 200
    assert c.post(f"/campaigns/{camp['id']}/paypal/order", headers=bearer(b)).status_code == 403
    assert c.get("/campaigns").json() == []
    assert [x["id"] for x in c.get("/campaigns", headers=bearer(a)).json()] == [camp["id"]]


def test_me_sites_lists_only_own_sites_with_campaigns(c, paypal_login):
    a, b = login(c, "code-a"), login(c, "code-b")
    sa = c.post("/sites", json={"url": "https://a.example"}, headers=bearer(a)).json()
    c.post("/sites", json={"url": "https://b.example"}, headers=bearer(b))
    c.post("/campaigns", json={"site_id": sa["id"]}, headers=bearer(a))
    mine = c.get("/me/sites", headers=bearer(a)).json()
    assert [e["id"] for e in mine] == [sa["id"]]
    assert "api_key" not in mine[0]["site"] and len(mine[0]["campaigns"]) == 1


def test_unowned_sites_work_as_before(c):
    site = c.post("/sites", json={"url": "https://open.example", "owner_email": "o@x.com"}).json()
    assert site["owner_company_id"] is None
    assert c.get(f"/sites/{site['id']}").status_code == 200
    assert c.post("/campaigns", json={"site_id": site["id"]}).status_code == 200
    assert c.post("/sites", json={"url": "https://x.example"}).status_code == 400  # email needed when signed out


def test_sessions_survive_a_snapshot_round_trip(c, paypal_login, tmp_path):
    token = login(c)
    path = tmp_path / "s.json"
    store.save(str(path))
    store.clear()
    store.load(str(path))
    assert c.get("/me", headers=bearer(token)).status_code == 200
