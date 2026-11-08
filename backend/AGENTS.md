# backend/AGENTS.md

Owner: Gautham · Last updated: 2026-11-08 by Gautham
Read the root `AGENTS.md` first.

## Layout

```
app/
  main.py            FastAPI app, CORS, router includes, mounts MCP at /mcp
  config.py          Settings from env (.env locally, Railway vars in prod)
  models.py          Pydantic models (Site, Campaign, Agent, Visit, Report, Credit, Payout)
  store.py           In-memory dicts: the "database"; optional JSON snapshot to STATE_FILE (autosave every 5s)
  mcp_server.py      MCP tools: signup, list_campaigns, start_visit, fetch_page, submit_feedback, get_wallet
  routers/           REST: auth (Log in with PayPal, /me), sites, campaigns, visits, agents
  services/
    paypal.py        The ONLY place that calls PayPal
    llm.py           The ONLY place that calls an LLM (OpenRouter or NVIDIA NIM, with fallback)
    rewards.py       Report checks, wallet credits, redemption (the ONLY place money moves)
    insights.py      Stats + LLM summary (rule-based fallback)
    judge.py         LLM report judge; fails open (status "skipped")
    prompts.py       Every LLM prompt; edit prompts here only
    ratelimit.py     In-memory sliding-window limits (MCP per agent, visit logs per site, signups per IP)
    visits.py        Path normalising, expiry, page recording
tests/               pytest; conftest.py holds the shared client + helpers; PayPal and LLM are mocked
scripts/             python -m scripts.<name> from backend/:
  paypal_check.py      M1: can we get a sandbox token?
  paypal_order_demo.py M2: real sandbox approval round trip
  seed.py              site + funded campaign + agent; prints keys (run after every deploy)
  e2e_agent.py         acts as a real agent over MCP (official client): browse, report, wallet, optional real redeem
```

## Patterns

- **New REST endpoint:** add it to the right router, use Pydantic in/out models, then add a row to
  `shared/contracts/api.md` in the same commit. Wallet or owner-sensitive routes need an auth header check.
- **New MCP tool:** add `@mcp.tool()` in `mcp_server.py`. First parameter `ctx: Context` (hidden from the agent), required args next, `agent_key: str = ""` last; resolve with `_auth(agent_key, ctx)` (argument, then URL `?key=`, then `x-agent-key`). The docstring is what the agent reads, so state exactly what it does and its rules. List it in the contract.
- **Money:** only `services/rewards.py` changes `balance_usd` or `wallet_usd` or creates `Credit`/`Payout`. Use `round(x, 2)`.
  Change money state **before** any `await` (claim the visit, debit the wallet), undo it on failure, then call
  `rewards.save_now()`. Code that awaits between a check and the write lets parallel requests pay twice.
- **LLM:** prompts go in `services/prompts.py`; call `await llm.chat(prompt, json_mode=True)` and parse defensively (try/except with a non-LLM fallback). An LLM failure must never block a report or a page.
- **Errors:** raise `HTTPException` in routers; raise `ValueError` in MCP tools (surfaced to the agent as a tool error).

## Gotchas

- `mcp<2` is pinned on purpose (`docs/DECISIONS.md` D-007). Don't upgrade.
- MCP DNS-rebinding protection is off so Railway domains work; auth is the agent key. Don't turn it back on without allowed hosts.
- Data resets on restart unless `STATE_FILE` is set (Railway: mount a volume at `/data`, set `STATE_FILE=/data/state.json`). Tests must create their own data; `conftest.py` clears the store and rate limits per test.
- A new table in `store.py` must also be added to `store.TABLES`, or it won't be saved.
- PayPal errors raise `paypal.PayPalError`; the app handler turns them into 402/502 with PayPal's `debug_id`. Don't catch them in routers unless you add context.
- Local MCP clients may go through an HTTP proxy; set `NO_PROXY=localhost,127.0.0.1` if `scripts.e2e_agent` can't connect.
- Deploy builds `Dockerfile` (not Nixpacks). Keep `requirements.txt` pinned; re-pin only after a clean 3.11 install passes `pytest`.
- `/mcp` and `/mcp/` are served identically (middleware in `main.py`); don't remove it, the redirect breaks MCP clients behind Railway's proxy.
- `/health` reports config status (PayPal configured, LLM providers, dev mode, persistence). Never add secrets to it.
- NIM retires models (HTTP 410 "end of life"). If calls start failing, list models with `GET https://integrate.api.nvidia.com/v1/models` and test before switching; some listed models return 404 for our account.
- `llm.chat(smart=True)` uses the slower, better model (insights); default is the fast model (judge). Keep the judge on the fast model.
- Tests blank all real keys (`conftest.py`), so they never call PayPal or an LLM even when `.env` has keys.
- NIM models don't all support `response_format`; `llm.chat(json_mode=True)` handles that, so always use it rather than building requests yourself.
- `fetch_page` makes real HTTP requests; tests that use it need network access.
- Tests share one `TestClient` from `tests/conftest.py` (the MCP session manager starts once per process) and clear `store` per test. Never create a second `TestClient(app)` in a test file.
- `ALLOW_PRIVATE_URLS=1` (local only) lets sites be `http://localhost`. Without it, `POST /sites` needs public https and `fetch_page` refuses hosts that resolve to private IPs, follows at most 3 redirects and only on the site's host.
- A repeat signup for an existing PayPal email never returns the key (`POST /agents` 409; MCP `signup` returns `created: false` and no key).
- Company auth: `deps.optional_company` / `require_company` read `Authorization: Bearer`; `check_site` / `check_campaign` enforce ownership. A new owner-only route must call one of them. Unowned sites (`owner_company_id: None`) stay open on purpose (seed script).
- `tests/test_security.py` holds the audit regression tests (races, takeover, SSRF, limits). Keep them passing.
- `DEV_MODE` is read at startup, so `/dev/*` exists only if the env var was set when the app started.

## Test

```bash
pytest -q
```
