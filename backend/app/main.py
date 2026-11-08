import asyncio
from datetime import datetime, timezone
import contextlib
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from . import db, store
from .config import settings
from .mcp_server import mcp
from .routers import agents, auth, campaigns, dev, sites, visits
from .services import llm, rewards
from .services.visits import prune as prune_visits
from .services.paypal import PayPalError

log = logging.getLogger(__name__)
SAVE_EVERY_S = 5


def _persist() -> None:
    if settings.database_url:
        db.save()
    elif settings.state_file:
        store.save(settings.state_file)


rewards.persist = _persist  # save right after money moves, not just on the timer


async def _autosave() -> None:
    while True:
        await asyncio.sleep(SAVE_EVERY_S)
        prune_visits(store.visits)  # on the event loop, so it never races a request
        now = datetime.now(timezone.utc)
        for k in [k for k, v in store.sessions.items() if v.expires_at < now]:
            del store.sessions[k]
        try:
            await asyncio.to_thread(_persist)
        except Exception as e:
            log.warning("state save failed: %s", e)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = None
    if settings.database_url:
        db.open_pool()
        db.load()
        task = asyncio.create_task(_autosave())
    elif settings.state_file:
        store.load(settings.state_file)
        task = asyncio.create_task(_autosave())
    async with mcp.session_manager.run():
        yield
    if task:
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task
        await asyncio.to_thread(_persist)
    db.close_pool()


app = FastAPI(title="AgentPulse API", lifespan=lifespan)
@app.exception_handler(PayPalError)
async def paypal_error(request: Request, e: PayPalError):
    """402 for problems the payer can fix (e.g. ORDER_NOT_APPROVED), 502 for PayPal auth/outage problems."""
    log.warning("PayPal error on %s: %s debug_id=%s", request.url.path, e, e.debug_id)
    return JSONResponse(status_code=402 if e.is_business_error else 502, content={
        "detail": f"PayPal: {e.issue or e.name}", "paypal": {"name": e.name, "issue": e.issue,
                                                             "message": e.message, "debug_id": e.debug_id}})


app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)
for r in (auth.router, sites.router, campaigns.router, visits.router, agents.router):
    app.include_router(r)
if settings.dev_mode:
    app.include_router(dev.router)
app.mount("/mcp", mcp.streamable_http_app())


@app.middleware("http")
async def mcp_no_redirect(request: Request, call_next):
    """Serve /mcp and /mcp/ the same. Otherwise /mcp 307-redirects, and behind Railway's proxy that redirect can
    point at http:// and break MCP clients."""
    if request.scope["path"] == "/mcp":
        request.scope["path"] = "/mcp/"
        request.scope["raw_path"] = b"/mcp/"
    return await call_next(request)


@app.get("/health")
def health():
    """Config status for deploy checks. Never returns secrets."""
    return {
        "ok": True,
        "paypal": {"configured": bool(settings.paypal_client_id and settings.paypal_client_secret),
                   "login_redirect_uri": settings.paypal_login_redirect_uri or "<api>/auth/paypal/callback",
                   "env": "sandbox" if "sandbox" in settings.paypal_base_url else "LIVE"},
        "llm_providers": [p.name for p in llm.providers()],
        "dev_mode": settings.dev_mode,
        "persistence": "postgres" if settings.database_url else ("file" if settings.state_file else "memory"),
        "counts": {"campaigns": len(store.campaigns), "agents": len(store.agents), "reports": len(store.reports)},
    }
