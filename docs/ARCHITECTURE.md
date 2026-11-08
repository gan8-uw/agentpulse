# Architecture

Last updated: 2026-11-08 by Gautham

## Components

| Component | Folder | Responsibility | Talks to |
| --- | --- | --- | --- |
| Backend API | `backend/app/routers/` | Sites, campaigns, visits, agents, wallet, insights | PayPal, LLM service |
| MCP server | `backend/app/mcp_server.py` (mounted at `/mcp`) | Agent tools | Backend services, demo store (`fetch_page`) |
| PayPal service | `backend/app/services/paypal.py` | OAuth token, Orders v2 create/capture (with `PayPal-Request-Id`), Payouts + batch status; errors become `PayPalError` (402 payer-fixable / 502 outage) | PayPal sandbox REST |
| Rewards service | `backend/app/services/rewards.py` | Report acceptance checks, wallet credits, redemption | Store, PayPal service |
| LLM service | `backend/app/services/llm.py` | All AI calls; primary provider from `LLM_PROVIDER`, falls back to the other | OpenRouter, NVIDIA NIM |
| Insights service | `backend/app/services/insights.py` | Stats (incl. outcomes per goal over time) + LLM summary and ranked fixes with evidence. Returns instantly (rule-based or cached); the smart model refreshes in the background after each accepted report | LLM service |
| Rate limiter | `backend/app/services/ratelimit.py` | Per-minute limits: MCP per agent, visit logs per site, signups per IP | n/a |
| Judge service | `backend/app/services/judge.py` | LLM scores each report 0 to 1 against logged page text; below 0.5 rejected; fails open | LLM service |
| Prompts | `backend/app/services/prompts.py` | Every LLM prompt | n/a |
| Demo store | `apps/demo-store/` | Eight-product server-rendered catalog with Product JSON-LD; `DEMO_FIXED=1` enables the policy; `middleware.ts` signs visit logs and forwards optional country, never IP | Backend `/visits/log` |
| Dashboard | `apps/dashboard/` | Company website registration, campaign funding, reports/insights, agent wallet; PayPal Checkout button | Backend REST through `lib/api.ts` |

## Data model (`backend/app/models.py`, dicts in `backend/app/store.py`)

Requests read and write the dicts. When `DATABASE_URL` is set, `app/db.py` loads and saves one Postgres snapshot of those dicts. Otherwise `STATE_FILE` does the same to a JSON file.

| Entity | Key fields | Notes |
| --- | --- | --- |
| Site | `id, url, owner_email, verify_token, api_key` | `api_key` is secret, returned once by `POST /sites` |
| Campaign | `id, site_id, budget_usd, reward_usd, tasks, status, balance_usd, paypal_order_id` | `status`: draft, active or exhausted |
| Agent | `id, name, paypal_email, api_key, wallet_usd` | One per PayPal email; `api_key` is the agent key |
| Visit | `token, campaign_id, agent_id, started_at, expires_at, pages, reported` | Expires after 30 min |
| Report | report fields + `accepted, reason` | Fields follow `shared/contracts/report.schema.json` |
| Credit | `agent_id, report_id, campaign_id, amount_usd` | One per accepted report |
| Payout | `agent_id, amount_usd, batch_id, status` | One per wallet redemption |

## Flows

**Fund a campaign:** dashboard `POST /sites`, then `POST /campaigns`. The PayPal button calls
`POST /campaigns/{id}/paypal/order`; on approval, `POST /campaigns/{id}/paypal/capture` sets the campaign to `active`
with balance = budget × 0.8.

**Company sign-in (D-021):** `/login` links to `GET /auth/paypal/start`. PayPal sends the company back to
`/auth/paypal/callback`, and the backend creates or finds the `Company` (by PayPal user ID), starts a 7-day `Session`,
and redirects to `<DASHBOARD_URL>/login/callback#session=<token>`. The dashboard stores the token and sends
`Authorization: Bearer` on every call. It lists the company's websites from `GET /me/sites`, so they follow the company
to any browser. Signed out, the dashboard falls back to the old browser-only workspace (site IDs in this browser).
Registration shows the site key once without persisting it. Domain verification is still not implemented. The agent wallet stores its agent ID/key locally under
the existing demo rule and sends `x-agent-key` on wallet, redemption, and payout-refresh requests.

**Visit and report:** agent `start_visit` returns a token. The agent browses through `fetch_page` (the server fetches and
logs the page) or directly with header `x-agentpulse-visit`, in which case the store middleware posts `/visits/log`
signed with `x-agentpulse-site-key`. `submit_feedback` runs the checks in `rewards._check`, then credits the wallet.

**Redeem:** dashboard `POST /agents/{id}/redeem` with `x-agent-key`. One PayPal Payouts call sends the whole balance.
The wallet is debited before PayPal is called and refunded if the call fails, and the payout ID is the PayPal
idempotency key, so a double click or retry can't pay twice. Money changes are saved to Postgres immediately, not
only on the 5-second timer.

## Security model (why each check exists)

| Check | Where | Stops |
| --- | --- | --- |
| Capture must match the campaign's own order, amount (USD), `reference_id`; one capture only | `routers/campaigns.py` | Activating a campaign with someone else's or a cheaper payment |
| `/dev/*` routes only when `DEV_MODE=1` | `main.py` | Free funding on the demo deploy |
| Site key on `/visits/log` | `routers/visits.py` | Forged proof of visit |
| `pages_visited` ⊆ logged pages, 30-min expiry, one report per visit | `services/rewards.py` | Made-up or replayed reports |
| Agent key on every MCP call except `signup` (URL `?key=`, header, or argument), `x-agent-key` on wallet routes | `mcp_server.py`, `routers/agents.py` | Impersonation, wallet snooping |
| One agent per PayPal email, 5 paid reports per campaign | `routers/agents.py`, `services/rewards.py` | Sybil farming |
| Owner session (Log in with PayPal) on owned sites, their campaigns, funding, reports and insights; one-time OAuth `state`; only token hashes stored | `routers/auth.py`, `routers/deps.py` | One company reading or funding another's campaigns |
| Repeat signup never returns an existing key | `routers/agents.py`, `mcp_server.py` | Wallet takeover by anyone who knows an email |
| Visit claimed before the judge runs; wallet debited before the payout call | `services/rewards.py` | Parallel requests paying twice |
| Visits only on funded campaigns; sites must be public https | `mcp_server.py`, `routers/sites.py` | Free proxying of unfunded sites |
| `fetch_page` only on the campaign's host and port, no private IPs, redirects re-checked, 2 MB cap | `mcp_server.py`, `services/visits.py` | SSRF into Railway's network or cloud metadata |
| Size limits on reports, campaigns and visit logs; budget ≥ $1, reward > 0 and ≤ pool | `models.py`, `routers/` | Bloated state, LLM cost, negative rewards |
| Signup limit keyed on the last `X-Forwarded-For` hop, plus a global hourly cap | `routers/deps.py` | Spoofed IPs bypassing the limit |
| Untrusted text wrapped in `<untrusted>` in prompts | `services/prompts.py` | Prompt injection into the judge |
| Same pay for every outcome | `services/rewards.py` | Slanted reports |
| Duplicate fingerprint per agent per campaign | `services/rewards.py` | Re-submitting the same report |
| LLM judge (fails open) | `services/judge.py` | Junk, made-up or personal-data reports |
| MCP host check disabled | `mcp_server.py` | Needed for Railway domains; auth is the agent key instead |

## Environment variables

| Service | Var | Public? |
| --- | --- | --- |
| backend | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_BASE_URL` | No |
| backend | `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | No |
| backend | `NVIDIA_API_KEY`, `NVIDIA_MODEL` (fast, judge), `NVIDIA_MODEL_SMART` (insights), `LLM_PROVIDER` (`openrouter` or `nim`) | No |
| backend | `OPENROUTER_MODEL_SMART` (optional; defaults to `OPENROUTER_MODEL`) | No |
| backend | `CORS_ORIGINS` (comma-separated frontend URLs) | No |
| backend | `DEV_MODE` (`1` enables `/dev/fund`; kept on for the demo as a PayPal backup, D-017) | No |
| backend | `MIN_REDEEM_USD` (default 0.25; must stay below 5 × reward) | No |
| backend | `DATABASE_URL` (pooled Neon Postgres URL; host ends in `-pooler`) | No |
| backend | `STATE_FILE` (JSON snapshot path; used only when `DATABASE_URL` is empty) | No |
| backend | `RATE_MCP_PER_MIN`, `RATE_VISITS_PER_MIN`, `RATE_SIGNUP_PER_MIN`, `RATE_SIGNUP_PER_HOUR` (defaults 60, 300, 20, 300) | No |
| backend | `DASHBOARD_URL` (where PayPal login returns, e.g. the dashboard's Vercel URL; default `http://localhost:3000`) | No |
| backend | `PAYPAL_LOGIN_REDIRECT_URI` (optional; default `<API>/auth/paypal/callback`; must match the PayPal app's return URL) | No |
| backend | `ALLOW_PRIVATE_URLS` (`1` = sites may be `http://localhost`; local dev only, never on a deploy) | No |
| demo-store | `NEXT_PUBLIC_API_URL` | Yes |
| demo-store | `AGENTPULSE_SITE_KEY` | **No** (server-only, used in middleware) |
| demo-store | `DEMO_FIXED` (`1` enables `/returns` and its links; all other values hide them) | No |
| dashboard | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID` (sandbox) | Yes |

## Deployment

- Railway: one service, Root Directory `backend`, built from `backend/Dockerfile` (Python 3.11, pinned deps, uvicorn with `--proxy-headers`), one replica, health check `/health`. Steps: `backend/README.md`. Set `DATABASE_URL` to the pooled Neon URL so redeploys keep data. `GET /health` then reports `persistence: postgres`.
- Vercel: two projects, Root Directory `apps/dashboard` and `apps/demo-store`.
- After deploying: put both Vercel URLs in the backend's `CORS_ORIGINS`; register the store with its Vercel URL so `fetch_page` can reach it.
