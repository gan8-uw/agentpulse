"""M2 check: fund a campaign through a real sandbox approval, end to end through the API.

Run the API first, then from backend/:
    python -m scripts.paypal_order_demo --api http://localhost:8000   (backend needs ALLOW_PRIVATE_URLS=1 for the localhost --site-url)
Approve in the browser as the sandbox OWNER PERSONAL account, then press Enter.
"""
import argparse

import httpx

from app.services.paypal import approve_url


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--api", default="http://localhost:8000")
    ap.add_argument("--site-url", default="http://localhost:3001")
    ap.add_argument("--budget", type=float, default=10.0)
    a = ap.parse_args()
    with httpx.Client(base_url=a.api, timeout=30) as c:
        site = c.post("/sites", json={"url": a.site_url, "owner_email": "owner@example.com"}).raise_for_status().json()
        camp = c.post("/campaigns", json={"site_id": site["id"], "budget_usd": a.budget}).raise_for_status().json()
        order = c.post(f"/campaigns/{camp['id']}/paypal/order").raise_for_status().json()["order_id"]
        print(f"Campaign {camp['id']}  order {order}\nApprove here:\n  {approve_url(order)}")
        input("Press Enter after approving... ")
        r = c.post(f"/campaigns/{camp['id']}/paypal/capture", json={"order_id": order})
        print(r.status_code, r.json())


if __name__ == "__main__":
    main()
