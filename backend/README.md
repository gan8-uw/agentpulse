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
- Storage is in-memory (`app/store.py`) to start; swap for Railway Postgres if time allows.

Layout: `routers/` REST endpoints, `mcp_server.py` agent tools, `services/paypal.py` Orders + Payouts,
`services/insights.py` LLM summary, `services/llm.py` LLM client: OpenRouter or NVIDIA NIM with fallback (all AI calls go here), `services/rewards.py` report acceptance, wallet credits, PayPal redemption.
