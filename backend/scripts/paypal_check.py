"""M1 check: can we get a PayPal sandbox token with the keys in .env?

Run from backend/:  python -m scripts.paypal_check
"""
import asyncio

from app.config import settings
from app.services import paypal


async def main() -> None:
    if not settings.paypal_client_id or not settings.paypal_client_secret:
        raise SystemExit("PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET missing in .env")
    token = await paypal._access_token()
    print(f"OK: got a PayPal token from {settings.paypal_base_url} ({token[:8]}...)")
    if "sandbox" not in settings.paypal_base_url:
        print("WARNING: PAYPAL_BASE_URL is not sandbox")


if __name__ == "__main__":
    asyncio.run(main())
