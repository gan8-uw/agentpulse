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
- Storage is in-memory (`app/store.py`). Set `STATE_FILE` to keep data across restarts; on Railway add a volume at `/data` and set `STATE_FILE=/data/state.json`.
- `GET /health` shows whether PayPal and LLM keys are configured, dev mode, and persistence. Use it after every deploy.
- Rate limits (per minute): 60 MCP calls per agent, 300 visit logs per site, 20 signups per IP. Over the limit: HTTP 429 or an MCP tool error.

Layout: `routers/` REST endpoints, `mcp_server.py` agent tools, `services/paypal.py` Orders + Payouts,
`services/insights.py` LLM summary, `services/llm.py` LLM client: OpenRouter or NVIDIA NIM with fallback (all AI calls go here), `services/rewards.py` report acceptance, wallet credits, PayPal redemption.

## Deploy to Railway

Railway builds `backend/Dockerfile` (set in `railway.json`): Python 3.11, pinned `requirements.txt`, one replica.

1. New service from the GitHub repo. **Settings → Root Directory: `backend`**. Branch: whichever you deploy (`dev` or `gautham`).
2. **Volume:** add one mounted at `/data`.
3. **Variables:**

   | Var | Value |
   | --- | --- |
   | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | sandbox app keys |
   | `PAYPAL_BASE_URL` | `https://api-m.sandbox.paypal.com` |
   | `NVIDIA_API_KEY` | your key |
   | `LLM_PROVIDER` | `nim` |
   | `DEV_MODE` | `1` (demo backup for funding, D-017) |
   | `STATE_FILE` | `/data/state.json` |
   | `CORS_ORIGINS` | the dashboard and store Vercel URLs, comma-separated, plus `http://localhost:3000,http://localhost:3001` |

4. **Networking → Generate Domain.** Open `https://<domain>/health` and check: `paypal.configured: true`, `env: sandbox`, `llm_providers: ["nim"]`, `dev_mode: true`, `persistence: "file"`.
5. Seed: `python -m scripts.seed --api https://<domain> --site-url <store URL> --dev`. Give Shamika `AGENTPULSE_SITE_KEY`; add `claude_connector_url` as a custom connector in Claude.
6. Smoke test: `python -m scripts.e2e_agent --api https://<domain> --agent-key <agent_key>` (needs the store deployed).

