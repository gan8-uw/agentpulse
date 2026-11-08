from fastapi import HTTPException, Request

from ..config import settings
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
