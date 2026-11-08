from fastapi import APIRouter, Depends, HTTPException
from typing import Annotated

from pydantic import BaseModel, Field, field_validator

from .. import store
from .deps import signup_limit
from ..models import Campaign, Report
from ..services import insights, paypal
from ..services import rewards
from ..services.rewards import PLATFORM_FEE

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


class CampaignIn(BaseModel):
    site_id: str
    budget_usd: float = Field(10.0, ge=1, le=1000)
    reward_usd: float = Field(0.08, gt=0, le=1)
    tasks: list[Annotated[str, Field(min_length=1, max_length=200)]] = Field(default_factory=list, max_length=10)

    @field_validator("budget_usd", "reward_usd")
    @classmethod
    def _cents(cls, v: float) -> float:
        if round(v, 2) != v:
            raise ValueError("use whole cents (at most 2 decimals)")
        return v


class CaptureIn(BaseModel):
    order_id: str


def _get(cid: str) -> Campaign:
    if cid not in store.campaigns:
        raise HTTPException(404, "campaign not found")
    return store.campaigns[cid]


@router.post("", response_model=Campaign, dependencies=[Depends(signup_limit)])
def create_campaign(body: CampaignIn):
    if body.site_id not in store.sites:
        raise HTTPException(404, "site not found")
    if body.reward_usd > round(body.budget_usd * (1 - PLATFORM_FEE), 2):
        raise HTTPException(400, "reward_usd is larger than the reward pool")
    c = Campaign(**body.model_dump())
    store.campaigns[c.id] = c
    return c


@router.get("", response_model=list[Campaign])
def list_campaigns(site_id: str | None = None):
    return [c for c in store.campaigns.values() if not site_id or c.site_id == site_id]


@router.post("/{cid}/paypal/order")
async def create_order(cid: str):
    c = _get(cid)
    if c.status != "draft":
        raise HTTPException(409, "campaign already funded")
    c.paypal_order_id = await paypal.create_order(c.budget_usd, c.id)
    return {"order_id": c.paypal_order_id}


def verify_capture(c: Campaign, res: dict) -> str:
    """Check a PayPal capture response really paid for this campaign. Returns the capture ID or raises."""
    if res.get("status") != "COMPLETED":
        raise HTTPException(402, f"capture status {res.get('status')}")
    try:
        unit = res["purchase_units"][0]
        cap = unit["payments"]["captures"][0]
    except (KeyError, IndexError):
        raise HTTPException(502, "unexpected PayPal capture response")
    if unit.get("reference_id") != c.id:
        raise HTTPException(409, "order belongs to a different campaign")
    amount = cap.get("amount", {})
    if amount.get("currency_code") != "USD" or abs(float(amount.get("value", 0)) - c.budget_usd) > 0.001:
        raise HTTPException(409, "captured amount does not match campaign budget")
    if cap.get("status") != "COMPLETED":
        raise HTTPException(402, f"capture status {cap.get('status')}")
    return cap["id"]


def activate(c: Campaign) -> None:
    # Reward pool = budget minus platform fee (e.g. $10 -> $8.00 = 100 reports at $0.08)
    c.status, c.balance_usd = "active", round(c.budget_usd * (1 - PLATFORM_FEE), 2)


@router.post("/{cid}/paypal/capture", response_model=Campaign)
async def capture(cid: str, body: CaptureIn):
    c = _get(cid)
    if c.status != "draft":
        raise HTTPException(409, "campaign already funded")
    if not c.paypal_order_id or body.order_id != c.paypal_order_id:
        raise HTTPException(409, "order_id does not match this campaign's order")
    c.paypal_capture_id = verify_capture(c, await paypal.capture_order(body.order_id))
    activate(c)
    rewards.save_now()
    return c


@router.get("/{cid}/reports", response_model=list[Report])
def reports(cid: str):
    _get(cid)
    return [r for r in store.reports.values() if r.campaign_id == cid]


@router.get("/{cid}/insights")
async def campaign_insights(cid: str, wait: bool = False):
    """Returns at once. If `refreshing` is true, AI insights are being computed: poll again in ~5s (or pass wait=true)."""
    _get(cid)
    return await insights.summarize(cid, wait=wait)
