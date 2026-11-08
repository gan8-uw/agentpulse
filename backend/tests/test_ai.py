"""LLM judge, duplicate detection and insights, with the LLM stubbed."""
import json

import pytest

from app import store
from app.services import llm

from .conftest import call, report, setup, visit


def submit(c, agent, token, rep):
    _, out = call(c, "submit_feedback", {"agent_key": agent["api_key"], "visit_token": token, "report": rep})
    return json.loads(out)


@pytest.fixture()
def fake_llm(monkeypatch):
    state = {"reply": '{"score": 0.9, "reason": "grounded"}', "fail": False}
    monkeypatch.setattr(llm, "providers", lambda: ["stub"])

    async def chat(prompt, **k):
        if state["fail"]:
            raise RuntimeError("llm down")
        return state["reply"]

    monkeypatch.setattr(llm, "chat", chat)
    return state


def test_judge_passes(c, fake_llm):
    site, camp, agent = setup(c)
    out = submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))
    assert out["accepted"] is True
    r = next(iter(store.reports.values()))
    assert r.judge_status == "passed" and r.judge_score == 0.9


def test_judge_rejects_junk(c, fake_llm):
    fake_llm["reply"] = '{"score": 0.1, "reason": "generic filler"}'
    site, camp, agent = setup(c)
    out = submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))
    assert out["accepted"] is False and "judge" in out["reason"]
    assert store.agents[agent["id"]].wallet_usd == 0


def test_judge_fails_open(c, fake_llm):
    fake_llm["fail"] = True
    site, camp, agent = setup(c)
    out = submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))
    assert out["accepted"] is True
    assert next(iter(store.reports.values())).judge_status == "skipped"


def test_no_llm_means_skipped(c):
    site, camp, agent = setup(c)
    assert submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))["accepted"] is True
    assert next(iter(store.reports.values())).judge_status == "skipped"


def test_duplicate_rejected(c):
    site, camp, agent = setup(c)
    assert submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))["accepted"] is True
    out = submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))
    assert out["accepted"] is False and "duplicate" in out["reason"]


def test_insights_show_fail_to_success_flip_without_llm(c):
    site, camp, agent = setup(c)
    submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))
    fixed = report(["/returns"]) | {"outcome": "success", "missing_or_unclear": []}
    submit(c, agent, visit(c, site, camp, agent, path="/returns"), fixed)
    ins = c.get(f"/campaigns/{camp['id']}/insights").json()
    assert ins["source"] == "rules"
    assert [x["outcome"] for x in ins["stats"]["by_goal"]["find returns policy"]] == ["fail", "success"]
    assert ins["fixes"][0]["title"] == "Add clear info: returns policy" and len(ins["fixes"][0]["evidence"]) == 1


def test_insights_uses_llm_when_available(c, fake_llm):
    site, camp, agent = setup(c)
    submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))
    fake_llm["reply"] = json.dumps({"summary": "Agents can't find returns.", "fixes": [
        {"title": "Add a returns policy page", "detail": "Link it in the footer.", "count": 1, "evidence": []}]})
    ins = c.get(f"/campaigns/{camp['id']}/insights?wait=true").json()
    assert ins["source"] == "llm" and ins["fixes"][0]["title"] == "Add a returns policy page"


def test_insights_fast_path_returns_rules_while_refreshing(c, fake_llm):
    site, camp, agent = setup(c)
    fake_llm["reply"] = '{"score": 0.9, "reason": "ok"}'  # judge reply; insights refresh will fail to parse and stay rules
    submit(c, agent, visit(c, site, camp, agent), report(["/shipping"]))
    ins = c.get(f"/campaigns/{camp['id']}/insights").json()
    assert ins["source"] in ("rules", "llm") and "refreshing" in ins
    assert ins["fixes"]  # never empty while waiting
