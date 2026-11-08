"""Accept or reject a report, credit the wallet, and redeem wallets via PayPal Payouts."""
import hashlib
import logging
import json
from typing import Callable

from .. import store
from ..config import settings
from ..models import Credit, Payout, Report, ReportIn
from . import paypal
from .insights import refresh_in_background
from .judge import judge
from .visits import is_live, normalize

log = logging.getLogger(__name__)

PLATFORM_FEE = 0.20              # AgentPulse keeps 20% of each campaign; 80% is the reward pool
MAX_REPORTS_PER_AGENT_PER_CAMPAIGN = 5

# Called right after every money change so a restart can't roll a wallet back (main.py sets it to the real saver).
persist: Callable[[], None] = lambda: None


def save_now() -> None:
    try:
        persist()
    except Exception as e:  # the 5s autosave retries; never fail a request on a save error
        log.warning("immediate save failed: %s", e)


def _check(visit, campaign, data: ReportIn) -> str:
    if visit.reported:
        return "visit already reported"
    if not is_live(visit):
        return "visit expired"
    if not visit.pages:
        return "no logged visit for this token"
    claimed = {normalize(p) for p in data.pages_visited}
    if not claimed or not claimed <= set(visit.pages):
        return "pages_visited don't match the server's visit log"
    if campaign.status != "active" or campaign.balance_usd < campaign.reward_usd:
        return "campaign not funded"
    done = sum(1 for r in store.reports.values()
               if r.accepted and r.agent_id == visit.agent_id and r.campaign_id == campaign.id)
    if done >= MAX_REPORTS_PER_AGENT_PER_CAMPAIGN:
        return "per-agent cap reached for this campaign"
    fp = fingerprint(data)
    if any(r.accepted and r.agent_id == visit.agent_id and r.campaign_id == campaign.id and r.fingerprint == fp
           for r in store.reports.values()):
        return "duplicate of an earlier report"
    # Pay the same for success/partial/fail so agents aren't nudged toward any outcome.
    return ""


def fingerprint(data: ReportIn) -> str:
    key = [data.goal.strip().lower(), sorted(m.strip().lower() for m in data.missing_or_unclear), data.outcome]
    return hashlib.sha256(json.dumps(key).encode()).hexdigest()[:16]


async def submit(visit_token: str, data: ReportIn) -> tuple[Report, Credit | None]:
    visit = store.visits.get(visit_token)
    if not visit:
        raise ValueError("unknown visit token")
    campaign = store.campaigns[visit.campaign_id]
    report = Report(**data.model_dump(), visit_token=visit_token,
                    campaign_id=campaign.id, agent_id=visit.agent_id)
    report.fingerprint = fingerprint(data)
    report.reason = _check(visit, campaign, data)
    if not report.reason:
        # Claim the visit before the first await, so parallel submits for one token can't all pass the checks.
        visit.reported = True
        report.judge_status, report.judge_score, why = await judge(data, visit)  # fails open
        if report.judge_status == "rejected":
            report.reason = f"judge: {why}"
        else:  # other reports may have landed while the judge ran: re-check cap, duplicates and balance
            visit.reported = False
            report.reason = _check(visit, campaign, data)
            visit.reported = True
        if report.reason:
            visit.reported = False  # let an honest retry on this visit through
    report.accepted = not report.reason
    store.reports[report.id] = report
    if not report.accepted:
        return report, None

    campaign.balance_usd = round(campaign.balance_usd - campaign.reward_usd, 2)
    if campaign.balance_usd < campaign.reward_usd:
        campaign.status = "exhausted"

    agent = store.agents[visit.agent_id]
    agent.wallet_usd = round(agent.wallet_usd + campaign.reward_usd, 2)
    credit = Credit(agent_id=agent.id, report_id=report.id, campaign_id=campaign.id,
                    amount_usd=campaign.reward_usd)
    store.credits[credit.id] = credit
    save_now()
    refresh_in_background(campaign.id)  # owner's AI insights are ready by the time they look
    return report, credit


async def redeem(agent_id: str) -> Payout:
    """User cashes out their whole wallet to their PayPal account.

    The wallet is debited before PayPal is called, so parallel redeems can't each send the balance;
    it is refunded if PayPal fails. The payout ID doubles as PayPal-Request-Id, so a retry can't pay twice.
    """
    agent = store.agents[agent_id]
    if agent.wallet_usd < settings.min_redeem_usd:
        raise ValueError(f"wallet below ${settings.min_redeem_usd:.2f} minimum")
    payout = Payout(agent_id=agent.id, amount_usd=agent.wallet_usd)
    agent.wallet_usd = 0.0
    store.payouts[payout.id] = payout
    save_now()
    try:
        res = await paypal.send_payout(agent.paypal_email, payout.amount_usd, "AgentPulse wallet redemption",
                                       request_id=payout.id)
        payout.batch_id, payout.status = res["batch_id"], res["status"]
    except paypal.PayPalError as e:  # refund the wallet
        agent.wallet_usd = round(agent.wallet_usd + payout.amount_usd, 2)
        payout.status = f"ERROR: {e.issue or e.name} (debug_id {e.debug_id})"
    except Exception as e:  # network etc.; refund the wallet
        agent.wallet_usd = round(agent.wallet_usd + payout.amount_usd, 2)
        payout.status = f"ERROR: {e}"
    save_now()
    return payout
