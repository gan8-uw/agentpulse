"""Summarize a campaign's reports into ranked fixes for the site owner."""
import json
from collections import Counter, defaultdict

from .. import store
from . import llm, prompts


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


async def summarize(campaign_id: str) -> dict:
    s = stats(campaign_id)
    fixes, summary, source = _fallback_fixes(campaign_id, s), "", "rules"
    if llm.providers() and s["reports"]:
        rs = [r.model_dump(mode="json", include={"id", "created_at", "goal", "pages_visited", "data_extracted",
                                                 "missing_or_unclear", "outcome", "notes"})
              for r in _accepted(campaign_id)][-50:]
        try:
            out = json.loads(await llm.chat(prompts.INSIGHTS.replace("{reports}", json.dumps(rs)), json_mode=True))
            summary, fixes, source = out["summary"], out["fixes"], "llm"
        except Exception as e:  # keep the rule-based fixes
            summary = f"(AI summary unavailable: {e})"[:200]
    return {"summary": summary, "fixes": fixes, "source": source, "stats": s}
