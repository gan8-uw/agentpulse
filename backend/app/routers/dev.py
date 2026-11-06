"""Dev-only routes. Mounted only when DEV_MODE=1 (see main.py). Never enable on the demo deploy."""
from fastapi import APIRouter, HTTPException

from .. import store
from ..models import Campaign
from .campaigns import activate

router = APIRouter(prefix="/dev", tags=["dev"])


@router.post("/fund/{cid}", response_model=Campaign)
def fund(cid: str):
    """Activate a draft campaign without PayPal (pool = budget minus platform fee)."""
    c = store.campaigns.get(cid)
    if not c:
        raise HTTPException(404, "campaign not found")
    if c.status != "draft":
        raise HTTPException(409, "campaign already funded")
    activate(c)
    return c
