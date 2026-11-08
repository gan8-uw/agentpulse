from datetime import datetime, timedelta, timezone
import json
from typing import Annotated, Literal
from uuid import uuid4

from pydantic import BaseModel, Field, field_validator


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
    owner_company_id: str | None = None  # set when created by a signed-in company; then only it can manage the site


class Company(BaseModel):
    """A website owner who signed in with PayPal. paypal_user_id is PayPal's stable ID for the account."""
    id: str = Field(default_factory=_id)
    paypal_user_id: str
    email: str = ""
    name: str = ""
    created_at: datetime = Field(default_factory=_now)


class Session(BaseModel):
    """Dashboard session. The key is the SHA-256 of the bearer token; the token itself is never stored."""
    token_hash: str
    company_id: str
    expires_at: datetime = Field(default_factory=lambda: _now() + timedelta(days=7))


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
    goal: str = Field(min_length=1, max_length=300)
    pages_visited: list[Annotated[str, Field(max_length=500)]] = Field(max_length=50)
    data_extracted: dict
    missing_or_unclear: list[Annotated[str, Field(max_length=200)]] = Field(max_length=20)
    outcome: Literal["success", "partial", "fail"]
    notes: str | None = Field(default=None, max_length=1000)
    region: str | None = Field(default=None, max_length=16)

    @field_validator("data_extracted")
    @classmethod
    def _small(cls, v: dict) -> dict:
        if len(json.dumps(v, default=str)) > 4000:
            raise ValueError("data_extracted is too large (max 4000 characters as JSON)")
        return v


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
