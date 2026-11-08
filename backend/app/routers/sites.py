from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .. import store
from .deps import check_site, optional_company, signup_limit
from ..models import Company, Site
from ..services.visits import site_origin

router = APIRouter(prefix="/sites", tags=["sites"])


class SiteIn(BaseModel):
    url: str = Field(max_length=300)
    owner_email: str = Field(default="", max_length=254)


@router.post("", response_model=Site, dependencies=[Depends(signup_limit)])
def create_site(body: SiteIn, company: Company | None = Depends(optional_company)):
    """Returns api_key once: the site puts it in AGENTPULSE_SITE_KEY to sign visit logs.
    Signed in (Bearer session): the site belongs to that company. owner_email defaults to the PayPal email."""
    try:
        origin = site_origin(body.url)
    except ValueError as e:
        raise HTTPException(400, str(e)) from e
    email = body.owner_email.strip() or (company.email if company else "")
    if not email:
        raise HTTPException(400, "owner_email is required when not signed in")
    site = Site(url=origin, owner_email=email, owner_company_id=company.id if company else None)
    store.sites[site.id] = site
    return site


@router.get("/{site_id}")
def get_site(site_id: str, company: Company | None = Depends(optional_company)):
    if site_id not in store.sites:
        raise HTTPException(404)
    check_site(store.sites[site_id], company)
    return store.sites[site_id].model_dump(exclude={"api_key"})
