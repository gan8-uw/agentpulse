"""PayPal sandbox: Orders v2 (fund campaigns) and Payouts (pay agents)."""
import time
from uuid import uuid4

import httpx

from ..config import settings

_token: dict = {"value": None, "exp": 0.0}


async def _access_token() -> str:
    if _token["value"] and _token["exp"] > time.time() + 60:
        return _token["value"]
    async with httpx.AsyncClient() as c:
        r = await c.post(
            f"{settings.paypal_base_url}/v1/oauth2/token",
            auth=(settings.paypal_client_id, settings.paypal_client_secret),
            data={"grant_type": "client_credentials"},
        )
        r.raise_for_status()
        d = r.json()
    _token.update(value=d["access_token"], exp=time.time() + d["expires_in"])
    return _token["value"]


async def _post(path: str, body: dict | None = None) -> dict:
    headers = {"Authorization": f"Bearer {await _access_token()}", "Content-Type": "application/json"}
    async with httpx.AsyncClient() as c:
        r = await c.post(f"{settings.paypal_base_url}{path}", json=body or {}, headers=headers)
        r.raise_for_status()
        return r.json()


async def _get(path: str) -> dict:
    headers = {"Authorization": f"Bearer {await _access_token()}"}
    async with httpx.AsyncClient() as c:
        r = await c.get(f"{settings.paypal_base_url}{path}", headers=headers)
        r.raise_for_status()
        return r.json()


def approve_url(order_id: str) -> str:
    """Where the buyer approves an order (used by scripts; the JS button handles this in the dashboard)."""
    host = "www.sandbox.paypal.com" if "sandbox" in settings.paypal_base_url else "www.paypal.com"
    return f"https://{host}/checkoutnow?token={order_id}"


async def create_order(amount_usd: float, reference: str) -> str:
    d = await _post("/v2/checkout/orders", {
        "intent": "CAPTURE",
        "purchase_units": [{
            "reference_id": reference,
            "description": "AgentPulse feedback campaign",
            "amount": {"currency_code": "USD", "value": f"{amount_usd:.2f}"},
        }],
    })
    return d["id"]


async def capture_order(order_id: str) -> dict:
    return await _post(f"/v2/checkout/orders/{order_id}/capture")


async def send_payout(email: str, amount_usd: float, note: str) -> dict:
    """Returns {batch_id, status}. Payouts must be enabled on the sandbox app."""
    d = await _post("/v1/payments/payouts", {
        "sender_batch_header": {
            "sender_batch_id": uuid4().hex,
            "email_subject": "AgentPulse reward",
        },
        "items": [{
            "recipient_type": "EMAIL",
            "receiver": email,
            "amount": {"currency": "USD", "value": f"{amount_usd:.2f}"},
            "note": note,
        }],
    })
    h = d["batch_header"]
    return {"batch_id": h["payout_batch_id"], "status": h["batch_status"]}


async def get_payout_batch(batch_id: str) -> str:
    """Current batch status: PENDING, PROCESSING, SUCCESS, DENIED, CANCELED."""
    d = await _get(f"/v1/payments/payouts/{batch_id}")
    return d["batch_header"]["batch_status"]
