"""Act as a real agent over MCP (official MCP client, streamable HTTP) and run the full loop.

    python -m scripts.e2e_agent --api http://localhost:8000 --agent-key <key> [--agent-id <id>] [--redeem]

Steps: list_campaigns -> start_visit -> fetch_page (home + a product + shipping) -> submit_feedback -> get_wallet,
then optionally redeem the wallet over REST (real PayPal Payouts in sandbox) and poll the payout status.
"""
import argparse
import asyncio
import json
import time

import httpx
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client


def _json(result):
    if result.isError:
        raise RuntimeError(result.content[0].text)
    return json.loads(result.content[0].text)


async def agent_run(api: str, key: str, goal: str) -> dict:
    async with streamablehttp_client(f"{api}/mcp/") as (read, write, _):
        async with ClientSession(read, write) as s:
            await s.initialize()
            tools = [t.name for t in (await s.list_tools()).tools]
            print("tools:", tools)
            camps = _json(await s.call_tool("list_campaigns", {"agent_key": key}))
            camps = camps if isinstance(camps, list) else [camps]
            camp = camps[0]
            print("campaign:", camp["campaign_id"], camp["site_url"], camp["tasks"])
            v = _json(await s.call_tool("start_visit", {"agent_key": key, "campaign_id": camp["campaign_id"]}))
            pages = []
            for url in ["/", "/shipping", "/returns"]:
                try:
                    p = _json(await s.call_tool("fetch_page", {"agent_key": key, "visit_token": v["visit_token"], "url": url}))
                except RuntimeError as e:
                    print("fetch failed", url, e)
                    continue
                print(f"fetched {url}: {p['status']} '{p['title']}' {len(p['text'])} chars")
                if p["status"] == 200:
                    pages.append(url)
            found_returns = "/returns" in pages
            report = {
                "goal": goal,
                "pages_visited": pages,
                "data_extracted": {"shipping": "found on /shipping"} if "/shipping" in pages else {},
                "missing_or_unclear": [] if found_returns else ["returns policy"],
                "outcome": "success" if found_returns else "fail",
                "notes": "Looked on home and shipping pages for a returns policy.",
            }
            out = _json(await s.call_tool("submit_feedback", {"agent_key": key, "visit_token": v["visit_token"], "report": report}))
            print("submit:", out)
            print("wallet:", _json(await s.call_tool("get_wallet", {"agent_key": key})))
            return out


def redeem(api: str, agent_id: str, key: str) -> None:
    h = {"x-agent-key": key}
    with httpx.Client(base_url=api, timeout=30) as c:
        r = c.post(f"/agents/{agent_id}/redeem", headers=h)
        print("redeem:", r.status_code, r.json())
        if r.status_code != 200 or not r.json().get("batch_id"):
            return
        pid = r.json()["id"]
        for _ in range(8):
            time.sleep(5)
            st = c.post(f"/agents/{agent_id}/payouts/{pid}/refresh", headers=h).json()["status"]
            print("payout status:", st)
            if st in ("SUCCESS", "DENIED", "CANCELED"):
                break


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", required=True)
    ap.add_argument("--agent-key", required=True)
    ap.add_argument("--agent-id")
    ap.add_argument("--goal", default="Find the store's returns policy")
    ap.add_argument("--runs", type=int, default=1)
    ap.add_argument("--redeem", action="store_true")
    a = ap.parse_args()
    api = a.api.rstrip("/")
    for i in range(a.runs):
        asyncio.run(agent_run(api, a.agent_key, a.goal if i == 0 else f"{a.goal} (run {i + 1})"))
    if a.redeem and a.agent_id:
        redeem(api, a.agent_id, a.agent_key)


if __name__ == "__main__":
    main()
