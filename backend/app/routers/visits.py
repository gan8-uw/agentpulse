from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from .. import store
from ..services.visits import record_page

router = APIRouter(prefix="/visits", tags=["visits"])


class VisitLog(BaseModel):
    visit_token: str
    path: str
    user_agent: str | None = None
    ip: str | None = None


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
    record_page(v, body.path)
    return {"ok": True}
