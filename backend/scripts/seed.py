"""Seed a site, a funded campaign and an agent. Run after every deploy (storage is in-memory).

From backend/:
    python -m scripts.seed --api http://localhost:8000 --site-url http://localhost:3001 --dev
--dev funds via /dev/fund (needs DEV_MODE=1). Without it, you'll be asked to approve a sandbox PayPal order.
A localhost --site-url needs ALLOW_PRIVATE_URLS=1 on the backend; a deployed backend needs a public https store URL.
Prints the site key (give to the store as AGENTPULSE_SITE_KEY) and the agent key (for the MCP client).
If --agent-email already has a wallet, the backend won't return its key again: reuse the saved connector URL,
or pass a new --agent-email.
"""
import argparse
import json

import httpx

from app.services.paypal import approve_url

TASKS = ["Find the store's returns policy", "Compare the two cheapest products and their shipping times"]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", required=True)
    ap.add_argument("--site-url", required=True)
    ap.add_argument("--owner-email", default="owner@example.com")
    ap.add_argument("--agent-email", default="agent-user@example.com", help="sandbox PERSONAL account that owns the wallet")
    ap.add_argument("--budget", type=float, default=10.0)
    ap.add_argument("--dev", action="store_true", help="fund with /dev/fund instead of PayPal")
    a = ap.parse_args()
    with httpx.Client(base_url=a.api.rstrip("/"), timeout=30) as c:
        site = c.post("/sites", json={"url": a.site_url, "owner_email": a.owner_email}).raise_for_status().json()
        camp = c.post("/campaigns", json={"site_id": site["id"], "budget_usd": a.budget, "tasks": TASKS}).raise_for_status().json()
        if a.dev:
            camp = c.post(f"/dev/fund/{camp['id']}").raise_for_status().json()
        else:
            order = c.post(f"/campaigns/{camp['id']}/paypal/order").raise_for_status().json()["order_id"]
            print(f"Approve as the sandbox owner account:\n  {approve_url(order)}")
            input("Press Enter after approving... ")
            camp = c.post(f"/campaigns/{camp['id']}/paypal/capture", json={"order_id": order}).raise_for_status().json()
        r = c.post("/agents", json={"name": "demo-agent", "paypal_email": a.agent_email})
        agent = None if r.status_code == 409 else r.raise_for_status().json()
    out = {
        "site_id": site["id"], "AGENTPULSE_SITE_KEY": site["api_key"],
        "campaign_id": camp["id"], "campaign_status": camp["status"], "pool_usd": camp["balance_usd"],
        "mcp_url": a.api.rstrip("/") + "/mcp",
    }
    if agent:
        out |= {"agent_id": agent["id"], "agent_key": agent["api_key"],
                "claude_connector_url": a.api.rstrip("/") + "/mcp/?key=" + agent["api_key"]}
    else:
        out["agent"] = f"{a.agent_email} already has a wallet; reuse its saved connector URL or pass a new --agent-email"
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
