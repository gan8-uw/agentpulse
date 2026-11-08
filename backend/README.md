# backend (owner: Gautham)

FastAPI + MCP server + PayPal sandbox. Deploys to Railway (Root Directory `backend`).

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt && cp .env.example .env
pytest -q
uvicorn app.main:app --reload --port 8000
```

- REST docs: http://localhost:8000/docs
- MCP endpoint: http://localhost:8000/mcp (streamable HTTP)
- Storage is the dicts in `app/store.py`. Set `DATABASE_URL` (pooled Neon URL) and restarts load the last Postgres snapshot. `STATE_FILE` is the file fallback when `DATABASE_URL` is empty.
- `GET /health` shows whether PayPal and LLM keys are configured, dev mode, and persistence. Use it after every deploy.
- Rate limits (per minute): 60 MCP calls per agent, 300 visit logs per site, 20 signups per IP (IP = last `X-Forwarded-For` hop), plus 300 signups per hour across everyone. Over the limit: HTTP 429 or an MCP tool error.
- Sites must be public `https://` URLs. For a local store (`http://localhost:3001`), set `ALLOW_PRIVATE_URLS=1` (already in `.env.example`). Never set it on Railway.

Layout: `routers/` REST endpoints, `mcp_server.py` agent tools, `services/paypal.py` Orders + Payouts,
`services/insights.py` LLM summary, `services/llm.py` LLM client: OpenRouter or NVIDIA NIM with fallback (all AI calls go here), `services/rewards.py` report acceptance, wallet credits, PayPal redemption.

## Deploy to Railway

Railway builds `backend/Dockerfile` (set in `railway.json`): Python 3.11, pinned `requirements.txt`, one replica.

1. New service from the GitHub repo. **Settings → Root Directory: `backend`**. Branch: whichever you deploy (`dev` or `gautham`).
2. **Variables:**

   | Var | Value |
   | --- | --- |
   | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | sandbox app keys |
   | `PAYPAL_BASE_URL` | `https://api-m.sandbox.paypal.com` |
   | `NVIDIA_API_KEY` | your key |
   | `LLM_PROVIDER` | `nim` |
   | `DEV_MODE` | `1` (demo backup for funding, D-017) |
   | `DATABASE_URL` | pooled Neon URL (host ends in `-pooler`) |
   | `CORS_ORIGINS` | the dashboard and store Vercel URLs, comma-separated, plus `http://localhost:3000,http://localhost:3001` |
   | `DASHBOARD_URL` | the dashboard's Vercel URL (PayPal login sends companies back here) |

   **Log in with PayPal (same sandbox app):** developer.paypal.com → Apps & Credentials → your sandbox app →
   Features → enable **Log in with PayPal** → Advanced settings: add the return URLs
   `https://<domain>/auth/paypal/callback` and `http://localhost:8000/auth/paypal/callback`, and tick
   **Full name** and **Email**. Save. Until then PayPal shows `invalid_redirect_uri`.

3. **Networking → Generate Domain.** Open `https://<domain>/health` and check: `paypal.configured: true`, `env: sandbox`, `llm_providers: ["nim"]`, `persistence: "postgres"`.
4. Seed: `python -m scripts.seed --api https://<domain> --site-url <store URL> --dev`. Give Shamika `AGENTPULSE_SITE_KEY`; add `claude_connector_url` as a custom connector in Claude.
5. Smoke test: `python -m scripts.e2e_agent --api https://<domain> --agent-key <agent_key>` (needs the store deployed).

