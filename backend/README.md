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
