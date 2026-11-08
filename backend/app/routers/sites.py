from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .. import store
from .deps import signup_limit
from ..models import Site
from ..services.visits import site_origin

router = APIRouter(prefix="/sites", tags=["sites"])


class SiteIn(BaseModel):
    url: str = Field(max_length=300)
    owner_email: str = Field(max_length=254)


@router.post("", response_model=Site, dependencies=[Depends(signup_limit)])
def create_site(body: SiteIn):
    """Returns api_key once: the site puts it in AGENTPULSE_SITE_KEY to sign visit logs."""
    try:
        origin = site_origin(body.url)
    except ValueError as e:
        raise HTTPException(400, str(e)) from e
    site = Site(url=origin, owner_email=body.owner_email.strip())
    store.sites[site.id] = site
    return site


@router.get("/{site_id}")
def get_site(site_id: str):
    if site_id not in store.sites:
        raise HTTPException(404)
    return store.sites[site_id].model_dump(exclude={"api_key"})
