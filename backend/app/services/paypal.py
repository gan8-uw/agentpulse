"""PayPal sandbox: Orders v2 (fund campaigns) and Payouts (pay agents)."""
import time
from urllib.parse import urlencode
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
    _raise(r)
    d = r.json()
    _token.update(value=d["access_token"], exp=time.time() + d["expires_in"])
    return _token["value"]


class PayPalError(Exception):
    """A PayPal API error with PayPal's own name, issue and debug_id (quote debug_id to PayPal support)."""

    def __init__(self, status: int, name: str, issue: str, message: str, debug_id: str | None):
        self.status, self.name, self.issue, self.message, self.debug_id = status, name, issue, message, debug_id
        super().__init__(f"{name}{f' ({issue})' if issue else ''}: {message}")

    @property
    def is_business_error(self) -> bool:
        """True for 4xx problems the user can fix (not approved, declined, bad input); False for auth/outages."""
        return self.status in (400, 404, 409, 422)


def _raise(r: httpx.Response) -> None:
    if r.is_success:
        return
    try:
        d = r.json()
    except ValueError:
        d = {}
    details = d.get("details") or [{}]
    raise PayPalError(r.status_code, d.get("name") or d.get("error") or f"HTTP_{r.status_code}",
                      details[0].get("issue", ""), d.get("message") or d.get("error_description") or r.text[:200],
                      d.get("debug_id"))


async def _post(path: str, body: dict | None = None, request_id: str | None = None) -> dict:
    headers = {"Authorization": f"Bearer {await _access_token()}", "Content-Type": "application/json"}
    if request_id:  # PayPal-Request-Id makes retries idempotent
        headers["PayPal-Request-Id"] = request_id
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(f"{settings.paypal_base_url}{path}", json=body or {}, headers=headers)
    _raise(r)
    return r.json()


async def _get(path: str) -> dict:
    headers = {"Authorization": f"Bearer {await _access_token()}"}
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.get(f"{settings.paypal_base_url}{path}", headers=headers)
    _raise(r)
    return r.json()


def approve_url(order_id: str) -> str:
    """Where the buyer approves an order (used by scripts; the JS button handles this in the dashboard)."""
    host = "www.sandbox.paypal.com" if "sandbox" in settings.paypal_base_url else "www.paypal.com"
    return f"https://{host}/checkoutnow?token={order_id}"


# ---- Log in with PayPal (Identity API), same sandbox app as Orders and Payouts ----

def login_url(state: str, redirect_uri: str) -> str:
    """Where the company signs in. The app needs Log in with PayPal enabled and redirect_uri listed as a return URL."""
    host = "www.sandbox.paypal.com" if "sandbox" in settings.paypal_base_url else "www.paypal.com"
    q = urlencode({"flowEntry": "static", "client_id": settings.paypal_client_id, "response_type": "code",
                   "scope": "openid profile email", "redirect_uri": redirect_uri, "state": state})
    return f"https://{host}/connect?{q}"


async def login_userinfo(code: str) -> dict:
    """Exchange the login code for a user token, then read the profile. Returns {user_id, email, name}."""
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(f"{settings.paypal_base_url}/v1/oauth2/token",
                         auth=(settings.paypal_client_id, settings.paypal_client_secret),
                         data={"grant_type": "authorization_code", "code": code})
        _raise(r)
        token = r.json()["access_token"]
        r = await c.get(f"{settings.paypal_base_url}/v1/identity/oauth2/userinfo",
                        params={"schema": "paypalv1.1"}, headers={"Authorization": f"Bearer {token}"})
        _raise(r)
    d = r.json()
    emails = d.get("emails") or []
    email = d.get("email") or next((e.get("value") for e in emails if e.get("primary")), None) or \
        (emails[0].get("value") if emails else "")
    user_id = d.get("user_id") or d.get("payer_id") or d.get("sub") or ""
    if not user_id:
        raise PayPalError(502, "NO_USER_ID", "", "PayPal userinfo had no user_id", None)
    return {"user_id": user_id, "email": (email or "").lower(), "name": d.get("name") or ""}


async def create_order(amount_usd: float, reference: str) -> str:
    d = await _post("/v2/checkout/orders", request_id=f"order-{reference}-{uuid4().hex[:8]}", body={
        "intent": "CAPTURE",
        "purchase_units": [{
            "reference_id": reference,
            "description": "AgentPulse feedback campaign",
            "amount": {"currency_code": "USD", "value": f"{amount_usd:.2f}"},
        }],
    })
    return d["id"]


async def capture_order(order_id: str) -> dict:
    return await _post(f"/v2/checkout/orders/{order_id}/capture", request_id=f"capture-{order_id}")


async def send_payout(email: str, amount_usd: float, note: str, request_id: str | None = None) -> dict:
    """Returns {batch_id, status}. Payouts must be enabled on the sandbox app.

    request_id (our payout ID) makes the call idempotent: PayPal returns the same batch on a retry.
    """
    d = await _post("/v1/payments/payouts", request_id=request_id and f"payout-{request_id}", body={
        "sender_batch_header": {
            "sender_batch_id": request_id or uuid4().hex,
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
