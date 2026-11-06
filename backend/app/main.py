import asyncio
import contextlib
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import store
from .config import settings
from .mcp_server import mcp
from .routers import agents, campaigns, dev, sites, visits
from .services import llm

log = logging.getLogger(__name__)
SAVE_EVERY_S = 5


async def _autosave() -> None:
    while True:
        await asyncio.sleep(SAVE_EVERY_S)
        try:
            store.save(settings.state_file)
        except Exception as e:
            log.warning("state save failed: %s", e)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = None
    if settings.state_file:
        store.load(settings.state_file)
        task = asyncio.create_task(_autosave())
    async with mcp.session_manager.run():
        yield
    if task:
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task
        store.save(settings.state_file)


app = FastAPI(title="AgentPulse API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)
for r in (sites.router, campaigns.router, visits.router, agents.router):
    app.include_router(r)
if settings.dev_mode:
    app.include_router(dev.router)
app.mount("/mcp", mcp.streamable_http_app())


@app.get("/health")
def health():
    """Config status for deploy checks. Never returns secrets."""
    return {
        "ok": True,
        "paypal": {"configured": bool(settings.paypal_client_id and settings.paypal_client_secret),
                   "env": "sandbox" if "sandbox" in settings.paypal_base_url else "LIVE"},
        "llm_providers": [p.name for p in llm.providers()],
        "dev_mode": settings.dev_mode,
        "persistence": "file" if settings.state_file else "memory",
        "counts": {"campaigns": len(store.campaigns), "agents": len(store.agents), "reports": len(store.reports)},
    }
