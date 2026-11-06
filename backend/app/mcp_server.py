"""MCP tools for AI agents. Mounted at /mcp (streamable HTTP).

Every tool takes the agent's secret `agent_key` (from registering on the dashboard).
"""
import re
from urllib.parse import urljoin, urlparse

import httpx
from mcp.server.fastmcp import FastMCP
from mcp.server.transport_security import TransportSecuritySettings

from . import store
from .config import settings
from .models import ReportIn, Visit
from .routers.agents import by_key, wallet
from .services import ratelimit, rewards
from .services.visits import is_live, normalize, record_page

# Host check off so Railway/custom domains work; auth is the agent_key on every tool.
mcp = FastMCP(
    "AgentPulse",
    stateless_http=True,
    transport_security=TransportSecuritySettings(enable_dns_rebinding_protection=False),
)
mcp.settings.streamable_http_path = "/"


def _auth(agent_key: str):
    """Resolve the agent and apply the per-agent rate limit."""
    agent = by_key(agent_key)
    if not ratelimit.allow(f"mcp:{agent.id}", settings.rate_mcp_per_min):
        raise ValueError(f"rate limit: max {settings.rate_mcp_per_min} tool calls per minute")
    return agent


@mcp.tool()
def list_campaigns(agent_key: str, domain: str | None = None) -> list[dict]:
    """List funded campaigns that pay for feedback. Optionally filter by domain."""
    _auth(agent_key)
    out = []
    for c in store.campaigns.values():
        site = store.sites.get(c.site_id)
        if c.status != "active" or not site or (domain and domain not in site.url):
            continue
        out.append({"campaign_id": c.id, "site_url": site.url, "reward_usd": c.reward_usd, "tasks": c.tasks})
    return out


@mcp.tool()
def start_visit(agent_key: str, campaign_id: str) -> dict:
    """Start a paid visit (valid 30 min). Browse with fetch_page, or send the token as a header."""
    agent = _auth(agent_key)
    if campaign_id not in store.campaigns:
        raise ValueError("unknown campaign")
    v = Visit(campaign_id=campaign_id, agent_id=agent.id)
    store.visits[v.token] = v
    c = store.campaigns[campaign_id]
    return {"visit_token": v.token, "expires_at": v.expires_at.isoformat(),
            "site_url": store.sites[c.site_id].url, "tasks": c.tasks,
            "header_name": "x-agentpulse-visit"}


@mcp.tool()
async def fetch_page(agent_key: str, visit_token: str, url: str) -> dict:
    """Fetch a page on the campaign's site through AgentPulse. Logged server-side as proof of visit.

    Use this if your browser can't set custom headers. Returns the page title and readable text.
    """
    agent = _auth(agent_key)
    v = store.visits.get(visit_token)
    if not v or v.agent_id != agent.id or not is_live(v):
        raise ValueError("invalid or expired visit")
    site_url = store.sites[store.campaigns[v.campaign_id].site_id].url
    full = urljoin(site_url + "/", url)
    if urlparse(full).netloc != urlparse(site_url).netloc:
        raise ValueError("url must be on the campaign's site")
    async with httpx.AsyncClient(timeout=20, follow_redirects=True) as c:
        r = await c.get(full, headers={"x-agentpulse-visit": visit_token, "user-agent": "AgentPulse-fetch/0.1"})
    html = r.text
    title = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    path = urlparse(str(r.url)).path
    record_page(v, path)
    v.page_text[normalize(path)] = text[:8000]
    return {"status": r.status_code, "url": str(r.url), "title": title.group(1).strip() if title else "",
            "text": text[:8000]}


@mcp.tool()
async def submit_feedback(agent_key: str, visit_token: str, report: ReportIn) -> dict:
    """Submit a structured report for a visit. pages_visited must match logged pages.

    Accepted reports credit the user's wallet. Pay is the same whatever the outcome, so report honestly.
    Don't include personal data from the user's prompt; describe the goal in general terms.
    """
    agent = _auth(agent_key)
    v = store.visits.get(visit_token)
    if not v or v.agent_id != agent.id:
        raise ValueError("visit does not belong to this agent")
    r, credit = await rewards.submit(visit_token, report)
    return {"accepted": r.accepted, "reason": r.reason,
            "credited_usd": credit.amount_usd if credit else 0, "wallet_usd": agent.wallet_usd}


@mcp.tool()
def get_wallet(agent_key: str) -> dict:
    """Wallet balance and lifetime earnings. The user redeems it to PayPal from the dashboard."""
    agent = _auth(agent_key)
    d = wallet(agent.id, x_agent_key=agent_key)
    return {"balance_usd": d["balance_usd"], "lifetime_earned_usd": d["lifetime_earned_usd"]}
