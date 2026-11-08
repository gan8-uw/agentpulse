import hashlib
from datetime import datetime, timezone

from fastapi import Header, HTTPException, Request

from .. import store
from ..config import settings
from ..models import Campaign, Company, Site
from ..services import ratelimit


def signup_ip(request: Request | None) -> str:
    """Client IP for rate limits. Uses the LAST X-Forwarded-For hop: Railway's edge adds it, while the first hop
    is whatever the client sent (uvicorn with --forwarded-allow-ips="*" would trust that one)."""
    if request is None:
        return "unknown"
    xff = request.headers.get("x-forwarded-for", "")
    if xff.strip():
        return xff.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


def check_signup_limit(ip: str) -> None:
    """Shared by REST and the MCP signup tool. Raises ValueError when the IP (or everyone together) is over the limit."""
    if not ratelimit.allow(f"signup:{ip}", settings.rate_signup_per_min):
        raise ValueError("too many requests, slow down")
    if not ratelimit.allow("signup:all", settings.rate_signup_per_hour, window=3600):
        raise ValueError("too many signups right now, try again later")


def signup_limit(request: Request) -> None:
    """Per-IP limit on creating sites, agents and campaigns."""
    try:
        check_signup_limit(signup_ip(request))
    except ValueError as e:
        raise HTTPException(429, str(e)) from e


# ---- Company sessions (Log in with PayPal) ----

def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def optional_company(authorization: str = Header(default="")) -> Company | None:
    """The signed-in company from `Authorization: Bearer <session>`, or None when there is no header.
    A header with a bad or expired token is a 401, so the dashboard knows to sign in again."""
    if not authorization:
        return None
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(401, "use Authorization: Bearer <session token>")
    s = store.sessions.get(token_hash(token.strip()))
    if not s or s.expires_at < datetime.now(timezone.utc) or s.company_id not in store.companies:
        raise HTTPException(401, "session expired; sign in with PayPal again")
    return store.companies[s.company_id]


def require_company(authorization: str = Header(default="")) -> Company:
    c = optional_company(authorization)
    if c is None:
        raise HTTPException(401, "sign in with PayPal first")
    return c


def can_manage(site: Site, company: Company | None) -> bool:
    """Owned sites: only their company. Unowned sites (seed script, before login existed): open, as before."""
    return site.owner_company_id is None or (company is not None and company.id == site.owner_company_id)


def check_site(site: Site, company: Company | None) -> None:
    if not can_manage(site, company):
        raise HTTPException(401 if company is None else 403, "this website belongs to another company")


def check_campaign(c: Campaign, company: Company | None) -> None:
    site = store.sites.get(c.site_id)
    if site:
        check_site(site, company)
