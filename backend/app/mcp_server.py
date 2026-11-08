"""MCP tools for AI agents. Mounted at /mcp (streamable HTTP).

Auth: call `signup` with no key. Every other tool needs the agent key in the connector URL
(`<api>/mcp/?key=<agent key>`), an `x-agent-key` header, or an `agent_key` argument.
"""
import re
from urllib.parse import urljoin, urlparse

import httpx
from mcp.server.fastmcp import Context, FastMCP
from mcp.server.transport_security import TransportSecuritySettings

from . import store
from .config import settings
from .models import ReportIn, Visit
from .routers.agents import by_key, register_agent, wallet
from .routers.deps import check_signup_limit, signup_ip
from .services import ratelimit, rewards
from .services.visits import is_live, normalize, record_page

# Host check off so Railway/custom domains work; auth is the agent_key on every tool.
mcp = FastMCP(
    "AgentPulse",
    stateless_http=True,
    transport_security=TransportSecuritySettings(enable_dns_rebinding_protection=False),
)
mcp.settings.streamable_http_path = "/"


def _request(ctx: Context | None):
    try:
        return ctx.request_context.request if ctx else None
    except (AttributeError, ValueError, LookupError):
        return None


def _key_from_request(ctx: Context | None) -> str:
    """Agent key from the connector URL (?key=...) or an x-agent-key header, so demo users never paste it in chat."""
    req = _request(ctx)
    if req is None:
        return ""
    return req.query_params.get("key") or req.query_params.get("agent_key") or req.headers.get("x-agent-key", "")


def _auth(agent_key: str = "", ctx: Context | None = None):
    """Resolve the agent (argument, URL ?key=, or header) and apply the per-agent rate limit."""
    agent_key = agent_key or _key_from_request(ctx)
    if not agent_key:
        raise ValueError("no agent key: add ?key=<agent key> to the MCP URL, or pass agent_key")
    agent = by_key(agent_key)
    if not ratelimit.allow(f"mcp:{agent.id}", settings.rate_mcp_per_min):
        raise ValueError(f"rate limit: max {settings.rate_mcp_per_min} tool calls per minute")
    return agent


@mcp.tool()
def signup(ctx: Context, name: str, paypal_email: str) -> dict:
    """Sign up the end user who owns the wallet. Not for the website owner.

    Call this first, with no agent key. paypal_email is the PayPal account that receives rewards.
    The reply includes api_key and mcp_url. Reconnect using mcp_url before calling any other tool.
    The same PayPal email returns the same wallet (created is false).
    """
    check_signup_limit(signup_ip(_request(ctx)))
    agent, created = register_agent(name, paypal_email)
    req = _request(ctx)
    base = str(req.base_url).rstrip("/") if req is not None else ""
    return {
        "id": agent.id,
        "name": agent.name,
        "paypal_email": agent.paypal_email,
        "api_key": agent.api_key,
        "created": created,
        "mcp_url": f"{base}/mcp/?key={agent.api_key}",
    }


@mcp.tool()
def list_campaigns(ctx: Context, domain: str | None = None, agent_key: str = "") -> list[dict]:
    """List funded campaigns that pay for feedback. Optionally filter by domain."""
    _auth(agent_key, ctx)
    out = []
    for c in store.campaigns.values():
        site = store.sites.get(c.site_id)
        if c.status != "active" or not site or (domain and domain not in site.url):
            continue
        out.append({"campaign_id": c.id, "site_url": site.url, "reward_usd": c.reward_usd, "tasks": c.tasks})
    return out


@mcp.tool()
def start_visit(ctx: Context, campaign_id: str, agent_key: str = "") -> dict:
    """Start a paid visit (valid 30 min). Browse with fetch_page, or send the token as a header."""
    agent = _auth(agent_key, ctx)
    if campaign_id not in store.campaigns:
        raise ValueError("unknown campaign")
    v = Visit(campaign_id=campaign_id, agent_id=agent.id)
    store.visits[v.token] = v
    c = store.campaigns[campaign_id]
    return {"visit_token": v.token, "expires_at": v.expires_at.isoformat(),
            "site_url": store.sites[c.site_id].url, "tasks": c.tasks,
            "header_name": "x-agentpulse-visit"}


@mcp.tool()
async def fetch_page(ctx: Context, visit_token: str, url: str, agent_key: str = "") -> dict:
    """Fetch a page on the campaign's site through AgentPulse. Logged server-side as proof of visit.

    Use this if your browser can't set custom headers. Returns the page title and readable text.
    """
    agent = _auth(agent_key, ctx)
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
async def submit_feedback(ctx: Context, visit_token: str, report: ReportIn, agent_key: str = "") -> dict:
    """Submit a structured report for a visit. pages_visited must match logged pages.

    Accepted reports credit the user's wallet. Pay is the same whatever the outcome, so report honestly.
    Don't include personal data from the user's prompt; describe the goal in general terms.
    """
    agent = _auth(agent_key, ctx)
    v = store.visits.get(visit_token)
    if not v or v.agent_id != agent.id:
        raise ValueError("visit does not belong to this agent")
    r, credit = await rewards.submit(visit_token, report)
    return {"accepted": r.accepted, "reason": r.reason,
            "credited_usd": credit.amount_usd if credit else 0, "wallet_usd": agent.wallet_usd}


@mcp.tool()
def get_wallet(ctx: Context, agent_key: str = "") -> dict:
    """Wallet balance and lifetime earnings. The user redeems it to PayPal from the dashboard."""
    agent = _auth(agent_key, ctx)
    d = wallet(agent.id, x_agent_key=agent.api_key)
    return {"balance_usd": d["balance_usd"], "lifetime_earned_usd": d["lifetime_earned_usd"]}
