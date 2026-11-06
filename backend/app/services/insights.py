"""Summarize a campaign's reports into ranked fixes for the site owner."""
import json
from collections import Counter

from .. import store
from ..config import settings
from . import llm


def stats(campaign_id: str) -> dict:
    rs = [r for r in store.reports.values() if r.campaign_id == campaign_id and r.accepted]
    outcomes = Counter(r.outcome for r in rs)
    missing = Counter(m.lower() for r in rs for m in r.missing_or_unclear)
    return {
        "reports": len(rs),
        "success_rate": round(outcomes["success"] / len(rs), 2) if rs else 0,
        "outcomes": dict(outcomes),
        "top_queries": [g for g, _ in Counter(r.goal for r in rs).most_common(5)],
        "most_missing": missing.most_common(5),
    }


async def summarize(campaign_id: str) -> dict:
    s = stats(campaign_id)
    fixes = [{"title": f"Add clear info: {m}", "detail": "", "count": n} for m, n in s["most_missing"]]
    summary = ""
    if settings.openrouter_api_key and s["reports"]:
        rs = [r.model_dump(mode="json") for r in store.reports.values()
              if r.campaign_id == campaign_id and r.accepted][:50]
        text = await llm.chat(
            "These are AI agent reports about visiting a website. Give a 2-sentence summary, "
            "then up to 5 concrete SEO/AEO fixes ranked by impact, as JSON "
            '{"summary": str, "fixes": [{"title": str, "detail": str, "count": int}]}.\n'
            + json.dumps(rs),
            json_mode=True,
        )
        try:
            out = json.loads(text)
            summary, fixes = out["summary"], out["fixes"]
        except Exception:
            summary = text
    return {"summary": summary, "fixes": fixes, "stats": s}
