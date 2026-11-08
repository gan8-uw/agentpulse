"""Log in with PayPal for the company dashboard. Same sandbox app (client ID + secret) as Orders and Payouts.

Flow: dashboard links to GET /auth/paypal/start -> PayPal sign-in -> GET /auth/paypal/callback (here) ->
redirect to <DASHBOARD_URL>/login/callback#session=<token>. The dashboard sends `Authorization: Bearer <token>`.
The token goes in the URL fragment, so it never reaches server logs. Only its SHA-256 is stored.
"""
import logging
import secrets
import time

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse

from .. import store
from ..config import settings
from ..models import Company, Session
from ..services import paypal, rewards
from .deps import require_company, signup_ip, signup_limit, token_hash

log = logging.getLogger(__name__)
router = APIRouter(tags=["auth"])
STATE_TTL_S = 600
_states: dict[str, float] = {}  # one-time OAuth states (memory is enough: a login takes seconds)


def _redirect_uri(request: Request) -> str:
    return settings.paypal_login_redirect_uri or str(request.url_for("paypal_callback"))


def _back(fragment: str) -> RedirectResponse:
    return RedirectResponse(f"{settings.dashboard_url.rstrip('/')}/login/callback#{fragment}", status_code=303)


@router.get("/auth/paypal/start", dependencies=[Depends(signup_limit)])
def paypal_start(request: Request):
    """Send the browser to PayPal's sign-in page."""
    if not (settings.paypal_client_id and settings.paypal_client_secret):
        raise HTTPException(503, "PayPal is not configured on the server")
    now = time.time()
    for s, t in list(_states.items()):
        if now - t > STATE_TTL_S:
            del _states[s]
    state = secrets.token_urlsafe(24)
    _states[state] = now
    return RedirectResponse(paypal.login_url(state, _redirect_uri(request)), status_code=307)


@router.get("/auth/paypal/callback", name="paypal_callback")
async def paypal_callback(request: Request, code: str = "", state: str = "", error: str = ""):
    """PayPal returns here. Creates or finds the company, starts a 7-day session, sends the browser back."""
    started = _states.pop(state, None)
    if started is None or time.time() - started > STATE_TTL_S:
        return _back("error=login_expired")
    if error or not code:
        return _back("error=cancelled")
    try:
        info = await paypal.login_userinfo(code)
    except Exception as e:  # PayPalError or network: show the dashboard a short reason, log the detail
        log.warning("PayPal login failed from %s: %s", signup_ip(request), e)
        return _back("error=paypal_login_failed")
    company = next((c for c in store.companies.values() if c.paypal_user_id == info["user_id"]), None)
    if company is None:
        company = Company(paypal_user_id=info["user_id"], email=info["email"], name=info["name"])
        store.companies[company.id] = company
    else:
        company.email, company.name = info["email"] or company.email, info["name"] or company.name
    token = secrets.token_urlsafe(32)
    store.sessions[token_hash(token)] = Session(token_hash=token_hash(token), company_id=company.id)
    rewards.save_now()
    return _back(f"session={token}")


@router.get("/me")
def me(company: Company = Depends(require_company)):
    return company.model_dump(exclude={"paypal_user_id"})


@router.post("/auth/logout")
def logout(request: Request, company: Company = Depends(require_company)):
    token = request.headers.get("authorization", "").partition(" ")[2].strip()
    store.sessions.pop(token_hash(token), None)
    return {"ok": True}


@router.get("/me/sites")
def my_sites(company: Company = Depends(require_company)):
    """The company's websites with their campaigns (newest site first). Site keys are never included."""
    out = []
    for s in reversed(list(store.sites.values())):
        if s.owner_company_id == company.id:
            out.append({"id": s.id, "site": s.model_dump(exclude={"api_key"}),
                        "campaigns": [c for c in store.campaigns.values() if c.site_id == s.id]})
    return out
