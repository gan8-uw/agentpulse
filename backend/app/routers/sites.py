from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from .. import store
from .deps import signup_limit
from ..models import Site

router = APIRouter(prefix="/sites", tags=["sites"])


class SiteIn(BaseModel):
    url: str
    owner_email: str


@router.post("", response_model=Site, dependencies=[Depends(signup_limit)])
def create_site(body: SiteIn):
    """Returns api_key once: the site puts it in AGENTPULSE_SITE_KEY to sign visit logs."""
    site = Site(**body.model_dump())
    store.sites[site.id] = site
    return site


@router.get("/{site_id}")
def get_site(site_id: str):
    if site_id not in store.sites:
        raise HTTPException(404)
    return store.sites[site_id].model_dump(exclude={"api_key"})
