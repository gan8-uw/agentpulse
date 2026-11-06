"""LLM judge for agent reports. Fails open: if no LLM is available the report is accepted as "skipped"."""
import json
import logging

from ..models import ReportIn, Visit
from . import llm, prompts

log = logging.getLogger(__name__)
THRESHOLD = 0.5


async def judge(report: ReportIn, visit: Visit) -> tuple[str, float | None, str]:
    """Returns (status, score, reason) with status in passed / rejected / skipped."""
    if not llm.providers():
        return "skipped", None, "no LLM configured"
    pages = "\n\n".join(f"--- {p} ---\n{visit.page_text.get(p, '(no text captured)')[:3000]}" for p in visit.pages)
    prompt = prompts.JUDGE.replace("{report}", report.model_dump_json(indent=2)).replace("{pages}", pages or "(none)")
    try:
        out = json.loads(await llm.chat(prompt, json_mode=True, max_tokens=200))
        score = max(0.0, min(1.0, float(out["score"])))
        reason = str(out.get("reason", ""))[:200]
    except Exception as e:  # LLM down or bad JSON: never block the demo
        log.warning("judge skipped: %s", e)
        return "skipped", None, f"judge unavailable: {e}"[:200]
    return ("passed" if score >= THRESHOLD else "rejected"), score, reason
