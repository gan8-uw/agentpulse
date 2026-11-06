from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field


def _id() -> str:
    return uuid4().hex[:12]


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Site(BaseModel):
    id: str = Field(default_factory=_id)
    url: str
    owner_email: str
    verify_token: str = Field(default_factory=_id)
    api_key: str = Field(default_factory=lambda: uuid4().hex)  # secret: signs visit logs


class Campaign(BaseModel):
    id: str = Field(default_factory=_id)
    site_id: str
    budget_usd: float
    reward_usd: float = 0.08
    tasks: list[str] = []
    status: Literal["draft", "active", "exhausted"] = "draft"
    balance_usd: float = 0.0
    paypal_order_id: str | None = None
    paypal_capture_id: str | None = None


class Agent(BaseModel):
    id: str = Field(default_factory=_id)
    name: str
    paypal_email: str  # the end user's PayPal: they own the wallet
    api_key: str = Field(default_factory=lambda: uuid4().hex)
    wallet_usd: float = 0.0  # accrued rewards, redeemed via PayPal Payouts


class Visit(BaseModel):
    token: str = Field(default_factory=lambda: uuid4().hex)
    campaign_id: str
    agent_id: str
    started_at: datetime = Field(default_factory=_now)
    expires_at: datetime = Field(default_factory=lambda: _now() + timedelta(minutes=30))
    pages: list[str] = []
    page_text: dict[str, str] = {}  # path -> readable text, filled by fetch_page (used by the judge)
    region: str | None = None
    reported: bool = False


class ReportIn(BaseModel):
    """Mirrors shared/contracts/report.schema.json."""
    goal: str
    pages_visited: list[str]
    data_extracted: dict
    missing_or_unclear: list[str]
    outcome: Literal["success", "partial", "fail"]
    notes: str | None = None
    region: str | None = None


class Report(ReportIn):
    id: str = Field(default_factory=_id)
    visit_token: str
    campaign_id: str
    agent_id: str
    accepted: bool = False
    reason: str = ""
    judge_status: Literal["passed", "rejected", "skipped", "not_run"] = "not_run"
    judge_score: float | None = None
    fingerprint: str = ""
    created_at: datetime = Field(default_factory=_now)


class Credit(BaseModel):
    """One reward credited to a wallet for an accepted report."""
    id: str = Field(default_factory=_id)
    agent_id: str
    report_id: str
    campaign_id: str
    amount_usd: float
    created_at: datetime = Field(default_factory=_now)


class Payout(BaseModel):
    """A wallet redemption sent through PayPal Payouts."""
    id: str = Field(default_factory=_id)
    agent_id: str
    amount_usd: float
    batch_id: str | None = None
    status: str = "PENDING"
