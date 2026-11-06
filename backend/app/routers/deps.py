from fastapi import HTTPException, Request

from ..config import settings
from ..services import ratelimit


def signup_limit(request: Request) -> None:
    """Per-IP limit on creating sites, agents and campaigns."""
    ip = request.client.host if request.client else "unknown"
    if not ratelimit.allow(f"signup:{ip}", settings.rate_signup_per_min):
        raise HTTPException(429, "too many requests, slow down")
