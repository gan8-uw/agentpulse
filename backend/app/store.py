"""In-memory store with an optional JSON snapshot (STATE_FILE) so restarts keep data."""
import json
import logging
import os
from pathlib import Path

from .models import Agent, Campaign, Company, Credit, Payout, Report, Session, Site, Visit

log = logging.getLogger(__name__)

sites: dict[str, Site] = {}
campaigns: dict[str, Campaign] = {}
agents: dict[str, Agent] = {}
visits: dict[str, Visit] = {}
reports: dict[str, Report] = {}
credits: dict[str, Credit] = {}
payouts: dict[str, Payout] = {}
companies: dict[str, Company] = {}
sessions: dict[str, Session] = {}  # keyed by token hash

TABLES = {"sites": (sites, Site), "campaigns": (campaigns, Campaign), "agents": (agents, Agent),
          "visits": (visits, Visit), "reports": (reports, Report), "credits": (credits, Credit),
          "payouts": (payouts, Payout), "companies": (companies, Company), "sessions": (sessions, Session)}


def clear() -> None:
    for table, _ in TABLES.values():
        table.clear()


def dump() -> dict:
    return {name: {k: v.model_dump(mode="json") for k, v in table.items()} for name, (table, _) in TABLES.items()}


def save(path: str) -> None:
    """Atomic write: temp file then rename, so a crash never leaves half a file."""
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(p.suffix + ".tmp")
    tmp.write_text(json.dumps(dump()))
    os.replace(tmp, p)


def restore(data: dict) -> None:
    """Replace every table from a snapshot. `dump()` is the matching shape."""
    for name, (table, model) in TABLES.items():
        table.clear()
        table.update({k: model.model_validate(v) for k, v in data.get(name, {}).items()})


def load(path: str) -> bool:
    p = Path(path)
    if not p.exists():
        return False
    restore(json.loads(p.read_text()))
    log.info("loaded state from %s (%d campaigns, %d reports)", path, len(campaigns), len(reports))
    return True
