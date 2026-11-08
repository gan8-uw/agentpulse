"""MCP tools for AI agents. Mounted at /mcp (streamable HTTP).

Auth: call `signup` with no key. Every other tool needs the agent key in the connector URL
(`<api>/mcp/?key=<agent key>`), an `x-agent-key` header, or an `agent_key` argument.
"""
import asyncio
import re
from urllib.parse import urljoin, urlparse

import httpx
from mcp.server.fastmcp import Context, FastMCP
from mcp.server.transport_security import TransportSecuritySettings

from . import store
from .config import settings
from .models import ReportIn, Visit
from .routers.agents import ALREADY_REGISTERED, by_key, register_agent, wallet
from .routers.deps import check_signup_limit, signup_ip
from .services import ratelimit, rewards
from .services.visits import assert_public_host, is_live, normalize, record_page, same_host

MAX_PAGE_BYTES = 2_000_000
MAX_REDIRECTS = 3

# Host check off so Railway/custom domains work; auth is the agent_key on every tool.
mcp = FastMCP(
    "AgentPulse",
    stateless_http=True,
    transport_security=TransportSecuritySettings(enable_dns_rebinding_protection=False),
)
mcp.settings.streamable_http_path = "/"


def _hostname(url_or_host: str) -> str:
    u = url_or_host.strip().lower()
    host = urlparse(u if "://" in u else f"https://{u}").hostname or ""
    return host.removeprefix("www.")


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
    If this PayPal email already has a wallet, the reply has created=false and no key: use the connector URL
    the user saved when they first signed up.
    """
    check_signup_limit(signup_ip(_request(ctx)))
    agent, created = register_agent(name, paypal_email)
    if not created:  # never hand out an existing wallet's key to whoever knows the email
        return {"id": agent.id, "created": False, "message": ALREADY_REGISTERED}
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
    """List funded campaigns that pay for feedback. Optionally filter by domain (exact hostname, e.g. "shop.example.com")."""
    _auth(agent_key, ctx)
    want = _hostname(domain) if domain else ""
    out = []
    for c in store.campaigns.values():
        site = store.sites.get(c.site_id)
        if c.status != "active" or not site or (want and _hostname(site.url) != want):
            continue
        out.append({"campaign_id": c.id, "site_url": site.url, "reward_usd": c.reward_usd, "tasks": c.tasks})
    return out


@mcp.tool()
def start_visit(ctx: Context, campaign_id: str, agent_key: str = "") -> dict:
    """Start a paid visit (valid 30 min) on a funded campaign from list_campaigns.

    Then read pages with fetch_page (preferred: the server keeps the page text that backs up your report),
    or send visit_token in the x-agentpulse-visit header if your browser can set headers.
    """
    agent = _auth(agent_key, ctx)
    c = store.campaigns.get(campaign_id)
    if not c:
        raise ValueError("unknown campaign")
    if c.status != "active":
        raise ValueError("campaign is not funded; pick one from list_campaigns")
    v = Visit(campaign_id=campaign_id, agent_id=agent.id)
    store.visits[v.token] = v
    return {"visit_token": v.token, "expires_at": v.expires_at.isoformat(),
            "site_url": store.sites[c.site_id].url, "tasks": c.tasks,
            "header_name": "x-agentpulse-visit"}


@mcp.tool()
async def fetch_page(ctx: Context, visit_token: str, url: str, agent_key: str = "") -> dict:
    """Fetch a page on the campaign's site through AgentPulse. Logged server-side as proof of visit.

    url can be a path ("/returns") or a full URL on the campaign's site. Returns the page title and readable
    text (first 8000 characters). List every page you read in pages_visited when you submit_feedback.
    """
    agent = _auth(agent_key, ctx)
    v = store.visits.get(visit_token)
    if not v or v.agent_id != agent.id or not is_live(v):
        raise ValueError("invalid or expired visit")
    site_url = store.sites[store.campaigns[v.campaign_id].site_id].url
    full = urljoin(site_url + "/", url)
    if not same_host(full, site_url):
        raise ValueError("url must be on the campaign's site")
    r, html = await _fetch_on_site(full, site_url, visit_token)
    title = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.S | re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    path = urlparse(str(r.url)).path
    record_page(v, path)
    v.page_text[normalize(path)] = text[:8000]
    return {"status": r.status_code, "url": str(r.url), "title": title.group(1).strip() if title else "",
            "text": text[:8000]}


async def _fetch_on_site(url: str, site_url: str, visit_token: str) -> tuple[httpx.Response, str]:
    """GET url, following at most MAX_REDIRECTS redirects and only on the site's own host; refuses private IPs.
    Reads at most MAX_PAGE_BYTES."""
    headers = {"x-agentpulse-visit": visit_token, "user-agent": "AgentPulse-fetch/0.2"}
    async with httpx.AsyncClient(timeout=20, follow_redirects=False) as c:
        for _ in range(MAX_REDIRECTS + 1):
            await asyncio.to_thread(assert_public_host, urlparse(url).hostname or "")
            async with c.stream("GET", url, headers=headers) as r:
                if r.is_redirect:
                    nxt = urljoin(url, r.headers.get("location", ""))
                    if not same_host(nxt, site_url):
                        raise ValueError("the page redirects off the campaign's site")
                    url = nxt
                    continue
                body = b""
                async for chunk in r.aiter_bytes():
                    body += chunk
                    if len(body) > MAX_PAGE_BYTES:
                        break
                return r, body[:MAX_PAGE_BYTES].decode(r.encoding or "utf-8", errors="replace")
    raise ValueError("too many redirects")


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
