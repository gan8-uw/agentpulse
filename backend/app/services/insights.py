"""Summarize a campaign's reports into ranked fixes for the site owner."""
import asyncio
import json
import logging
from collections import Counter, defaultdict

from .. import store
from . import llm, prompts

# LLM insights are slow (~10-25s); cache per campaign until a new accepted report arrives.
_cache: dict[str, tuple[int, dict]] = {}
_running: dict[str, asyncio.Task] = {}
log = logging.getLogger(__name__)


def _accepted(campaign_id: str):
    return sorted((r for r in store.reports.values() if r.campaign_id == campaign_id and r.accepted),
                  key=lambda r: r.created_at)


def stats(campaign_id: str) -> dict:
    rs = _accepted(campaign_id)
    outcomes = Counter(r.outcome for r in rs)
    missing = Counter(m.strip().lower() for r in rs for m in r.missing_or_unclear)
    by_goal: dict[str, list] = defaultdict(list)
    for r in rs:  # time-ordered, so a fail -> success flip after a fix is visible
        by_goal[r.goal.strip()].append({"at": r.created_at.isoformat(), "outcome": r.outcome, "report_id": r.id})
    return {
        "reports": len(rs),
        "success_rate": round(outcomes["success"] / len(rs), 2) if rs else 0,
        "outcomes": dict(outcomes),
        "top_queries": [g for g, _ in Counter(r.goal for r in rs).most_common(5)],
        "most_missing": missing.most_common(5),
        "by_goal": dict(by_goal),
        "regions": dict(Counter(store.visits[r.visit_token].region for r in rs
                                if r.visit_token in store.visits and store.visits[r.visit_token].region)),
    }


def _fallback_fixes(campaign_id: str, s: dict) -> list[dict]:
    rs = _accepted(campaign_id)
    out = []
    for item, n in s["most_missing"]:
        ev = [r.id for r in rs if item in (m.strip().lower() for m in r.missing_or_unclear)][:5]
        out.append({"title": f"Add clear info: {item}", "detail": "", "count": n, "evidence": ev})
    return out


async def _llm_insights(campaign_id: str, s: dict) -> dict:
    rs = [r.model_dump(mode="json", include={"id", "created_at", "goal", "pages_visited", "data_extracted",
                                             "missing_or_unclear", "outcome", "notes"})
          for r in _accepted(campaign_id)][-50:]
    try:
        out = json.loads(await llm.chat(prompts.INSIGHTS.replace("{reports}", json.dumps(rs)), json_mode=True,
                                        smart=True, max_tokens=1200))
        result = {"summary": out["summary"], "fixes": out["fixes"], "source": "llm"}
    except Exception as e:  # keep rule-based fixes; don't cache, so the next call retries
        log.warning("LLM insights failed: %s", e)
        return {"summary": "", "fixes": _fallback_fixes(campaign_id, s), "source": "rules"}
    _cache[campaign_id] = (s["reports"], result)
    return result


def refresh_in_background(campaign_id: str) -> None:
    """Start one LLM refresh for this campaign if none is running (called after each accepted report)."""
    if not llm.providers():
        return
    t = _running.get(campaign_id)
    if t and not t.done():
        return
    _running[campaign_id] = asyncio.create_task(_llm_insights(campaign_id, stats(campaign_id)))


async def summarize(campaign_id: str, wait: bool = False) -> dict:
    """Fast by default: returns cached LLM insights, or rule-based ones while an LLM refresh runs.

    `refreshing: true` means better insights are on the way; poll again in a few seconds. `wait=True` blocks for them.
    """
    s = stats(campaign_id)
    hit = _cache.get(campaign_id)
    if hit and hit[0] == s["reports"]:
        return {**hit[1], "stats": s, "refreshing": False}
    if not (llm.providers() and s["reports"]):
        return {"summary": "", "fixes": _fallback_fixes(campaign_id, s), "source": "rules", "stats": s,
                "refreshing": False}
    if wait:
        return {**await _llm_insights(campaign_id, s), "stats": s, "refreshing": False}
    refresh_in_background(campaign_id)
    stale = hit[1] if hit else {"summary": "", "fixes": _fallback_fixes(campaign_id, s), "source": "rules"}
    return {**stale, "stats": s, "refreshing": True}
