from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .mcp_server import mcp
from .routers import agents, campaigns, dev, sites, visits


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with mcp.session_manager.run():
        yield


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
    return {"ok": True}
