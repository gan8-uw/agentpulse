from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from .. import store
from ..config import settings
from ..services import ratelimit
from ..services.visits import record_page

import re

REGION = re.compile(r"[A-Za-z]{2}(-[A-Za-z0-9]{1,3})?")  # ISO country or country-subdivision

router = APIRouter(prefix="/visits", tags=["visits"])


class VisitLog(BaseModel):
    visit_token: str
    path: str
    user_agent: str | None = None
    ip: str | None = None  # accepted for compatibility, never stored
    region: str | None = None  # coarse only, e.g. "US" or "US-CA"


@router.post("/log")
def log_visit(body: VisitLog, x_agentpulse_site_key: str = Header(default="")):
    """Called by a partner site's middleware for each agent request.

    Must carry that site's secret key, so nobody can forge proof of visit by calling this directly.
    """
    v = store.visits.get(body.visit_token)
    if not v:
        raise HTTPException(404, "unknown visit token")
    site = store.sites[store.campaigns[v.campaign_id].site_id]
    if x_agentpulse_site_key != site.api_key:
        raise HTTPException(401, "bad site key")
    if not ratelimit.allow(f"visits:{site.id}", settings.rate_visits_per_min):
        raise HTTPException(429, "too many visit logs, slow down")
    record_page(v, body.path)
    if body.region and not v.region and REGION.fullmatch(body.region):
        v.region = body.region.upper()
    return {"ok": True}
