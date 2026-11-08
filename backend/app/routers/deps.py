from fastapi import HTTPException, Request

from ..config import settings
from ..services import ratelimit


def signup_ip(request: Request | None) -> str:
    if request is None or request.client is None:
        return "unknown"
    return request.client.host


def check_signup_limit(ip: str) -> None:
    """Shared by REST and the MCP signup tool. Raises ValueError when the IP is over the limit."""
    if not ratelimit.allow(f"signup:{ip}", settings.rate_signup_per_min):
        raise ValueError("too many requests, slow down")


def signup_limit(request: Request) -> None:
    """Per-IP limit on creating sites, agents and campaigns."""
    try:
        check_signup_limit(signup_ip(request))
    except ValueError as e:
        raise HTTPException(429, str(e)) from e
