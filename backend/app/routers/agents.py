import hmac

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel

from .. import store
from .deps import signup_limit
from ..models import Agent, Payout
from ..services import paypal, rewards

router = APIRouter(prefix="/agents", tags=["agents"])


class AgentIn(BaseModel):
    name: str
    paypal_email: str


def _get(agent_id: str) -> Agent:
    if agent_id not in store.agents:
        raise HTTPException(404)
    return store.agents[agent_id]


def key_ok(given: str, expected: str) -> bool:
    return bool(given) and hmac.compare_digest(given.encode(), expected.encode())


def by_key(api_key: str) -> Agent:
    a = next((a for a in store.agents.values() if key_ok(api_key, a.api_key)), None)
    if not a:
        raise HTTPException(401, "bad agent key")
    return a


def register_agent(name: str, paypal_email: str) -> tuple[Agent, bool]:
    """One wallet per PayPal account. Returns the agent and whether this call created it."""
    email = paypal_email.strip().lower()
    if "@" not in email or email.startswith("@") or email.endswith("@"):
        raise ValueError("paypal_email must be the end user's PayPal address")
    name = name.strip()
    if not name:
        raise ValueError("name is required")
    existing = next((a for a in store.agents.values() if a.paypal_email == email), None)
    if existing:
        return existing, False
    agent = Agent(name=name, paypal_email=email)
    store.agents[agent.id] = agent
    return agent, True


ALREADY_REGISTERED = ("a wallet already exists for this PayPal email; use the agent key or connector URL you saved "
                      "when you signed up")


@router.post("", response_model=Agent, dependencies=[Depends(signup_limit)])
def register(body: AgentIn):
    """End-user wallet signup. One wallet per PayPal account. A repeat signup gets 409 and never the key:
    otherwise anyone who knows an email could take over that wallet."""
    try:
        agent, created = register_agent(body.name, body.paypal_email)
    except ValueError as e:
        raise HTTPException(400, str(e)) from e
    if not created:
        raise HTTPException(409, ALREADY_REGISTERED)
    return agent


@router.get("/{agent_id}/wallet")
def wallet(agent_id: str, x_agent_key: str = Header(default="")):
    a = _get(agent_id)
    if not key_ok(x_agent_key, a.api_key):
        raise HTTPException(401, "bad agent key")
    credits = [c for c in store.credits.values() if c.agent_id == agent_id]
    payouts = [p for p in store.payouts.values() if p.agent_id == agent_id]
    return {
        "balance_usd": a.wallet_usd,
        "lifetime_earned_usd": round(sum(c.amount_usd for c in credits), 2),
        "credits": credits,
        "payouts": payouts,
    }


@router.post("/{agent_id}/payouts/{payout_id}/refresh", response_model=Payout)
async def refresh_payout(agent_id: str, payout_id: str, x_agent_key: str = Header(default="")):
    """Ask PayPal for the payout batch's latest status (PENDING -> SUCCESS)."""
    if not key_ok(x_agent_key, _get(agent_id).api_key):
        raise HTTPException(401, "bad agent key")
    p = store.payouts.get(payout_id)
    if not p or p.agent_id != agent_id:
        raise HTTPException(404)
    if p.batch_id:
        try:
            p.status = await paypal.get_payout_batch(p.batch_id)
        except paypal.PayPalError:
            raise  # handled by the app-level PayPal error handler
        except Exception as e:
            raise HTTPException(502, f"PayPal status check failed: {e}")
    return p


@router.post("/{agent_id}/redeem", response_model=Payout)
async def redeem(agent_id: str, x_agent_key: str = Header(default="")):
    if not key_ok(x_agent_key, _get(agent_id).api_key):
        raise HTTPException(401, "bad agent key")
    try:
        return await rewards.redeem(agent_id)
    except ValueError as e:
        raise HTTPException(400, str(e))
