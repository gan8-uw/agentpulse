"""Neon Postgres snapshot of the in-memory store.

The routers keep mutating the dicts in store.py. When DATABASE_URL is set, startup
loads the last snapshot into those dicts and a timer writes them back. The URL
should be the pooled one; the driver turns prepared statements off because
Neon's pooler runs in transaction mode.
"""

import logging
from pathlib import Path

from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from . import store
from .config import settings

log = logging.getLogger(__name__)

SCHEMA = (Path(__file__).resolve().parents[1] / "db" / "schema.sql").read_text()
_pool: ConnectionPool | None = None


def enabled() -> bool:
    return bool(settings.database_url)


def open_pool() -> None:
    global _pool
    if _pool is not None:
        return
    _pool = ConnectionPool(
        settings.database_url,
        min_size=1,
        max_size=4,
        kwargs={"prepare_threshold": None},
        open=True,
    )
    with _pool.connection() as conn:
        conn.execute(SCHEMA)
    log.info("postgres connected")


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


def load() -> bool:
    with _pool.connection() as conn:
        row = conn.execute("SELECT data FROM app_state WHERE id = 1").fetchone()
    if not row:
        log.info("postgres has no snapshot yet")
        return False
    store.restore(row[0])
    log.info("loaded state from postgres (%d campaigns, %d reports)", len(store.campaigns), len(store.reports))
    return True


def save() -> None:
    with _pool.connection() as conn:
        conn.execute(
            """
            INSERT INTO app_state (id, data, updated_at)
            VALUES (1, %s, now())
            ON CONFLICT (id) DO UPDATE
            SET data = EXCLUDED.data, updated_at = now()
            """,
            (Jsonb(store.dump()),),
        )
