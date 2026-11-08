# API contract (backend <-> frontends <-> agents)

Base URL: `NEXT_PUBLIC_API_URL` (local `http://localhost:8000`). JSON everywhere.
Owner of implementation: Gautham. Consumers: Shamika (dashboard, demo store).

## Company sign-in (dashboard): Log in with PayPal
| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| GET | `/auth/paypal/start` | | 307 to PayPal sign-in (same sandbox app as Checkout). 503 if PayPal isn't configured |
| GET | `/auth/paypal/callback?code&state` | | Called by PayPal. 303 to `<DASHBOARD_URL>/login/callback#session=<token>`, or `#error=cancelled\|login_expired\|paypal_login_failed` |
| GET | `/me` (Bearer) | | `{id, email, name, created_at}` of the signed-in company |
| GET | `/me/sites` (Bearer) | | `[{id, site, campaigns: [campaign]}]`: the company's websites (no site keys), newest first |
| POST | `/auth/logout` (Bearer) | | `{ok}`; ends the session |

Bearer = header `Authorization: Bearer <session token>`. Sessions last 7 days. A bad or expired token is 401 on any
endpoint, so the dashboard should clear it and show the signed-out state.

**Ownership.** `POST /sites` with a session makes the site belong to that company, and `owner_email` becomes optional
(it defaults to the PayPal email). For an owned site, `GET /sites/{id}`, `POST /campaigns`, the campaign PayPal
order and capture, `/reports` and `/insights` need that company's session: 401 without one, 403 with another
company's. Sites created without a session (seed script, before sign-in existed) stay open as before.
`GET /campaigns` returns only campaigns the caller may manage.

## Sites and campaigns (dashboard)
| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/sites` (Bearer optional) | `{url, owner_email?}` | `{id, url, verify_token, api_key}` (api_key shown once; site keeps it secret). `url` must be public `https://` (400 otherwise) and is stored as its origin |
| GET | `/sites/{site_id}` | | site |
| POST | `/campaigns` | `{site_id, budget_usd, reward_usd, tasks: [str]}` | campaign (status `draft`). 422 unless $1 ≤ budget ≤ $1000, 0 < reward ≤ $1, whole cents, ≤ 10 tasks of ≤ 200 chars; 400 if reward > pool |
| POST | `/campaigns/{id}/paypal/order` | | `{order_id}` for the PayPal JS button |
| POST | `/campaigns/{id}/paypal/capture` | `{order_id}` | campaign (status `active`, balance = budget × 0.8, `paypal_capture_id`). 409 if the order isn't this campaign's, the amount/reference doesn't match, or it's already funded |
| POST | `/dev/fund/{id}` | | **Dev only** (`DEV_MODE=1`, 404 otherwise): activates a draft campaign without PayPal |
| GET | `/campaigns?site_id=` | | `[campaign]` |
| GET | `/campaigns/{id}/insights?wait=false` | | Returns at once. `refreshing: true` = AI insights still being computed: show what you got and poll every ~5s until `refreshing: false`. `wait=true` blocks (~10-25s). Shape: `{summary, source: "llm"|"rules", refreshing, fixes: [{title, detail, count, evidence: [report_id]}], stats: {reports, success_rate, outcomes, top_queries, most_missing, by_goal: {goal: [{at, outcome, report_id}]}, regions}}` |
| GET | `/campaigns/{id}/reports` | | `[report]` incl. `accepted, reason, judge_status (passed/rejected/skipped/not_run), judge_score` |

## Visits (demo store middleware)
| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/visits/log` | `{visit_token, path, user_agent?, ip?, region?}` (`region` coarse like `US` or `US-CA`; IP never stored) + header `x-agentpulse-site-key` | `{ok}`; 401 without the right key |

The store forwards every request that carries header `x-agentpulse-visit: <token>`. Visits expire after 30 min.

## Agents (dashboard + MCP)
| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/agents` | `{name, paypal_email}` | `{id, api_key}`; one agent per PayPal email. **409** if the email already has a wallet (the key is never returned again) |
| GET | `/agents/{id}/wallet` (header `x-agent-key`) | | `{balance_usd, lifetime_earned_usd, credits, payouts}` |
| POST | `/agents/{id}/payouts/{payout_id}/refresh` (header `x-agent-key`) | | payout with latest PayPal batch status |
| POST | `/agents/{id}/redeem` (header `x-agent-key`) | | payout (whole balance to the user's PayPal via Payouts, min $0.25) |

## MCP (agents) at `/mcp` (streamable HTTP)

End-user signup does not need a key. Connect to `<api>/mcp` and call `signup` first.
Every other tool needs the key from that reply: connector URL `<api>/mcp/?key=<agent key>` (Claude custom connectors take only a URL), header `x-agent-key`, or an `agent_key` argument (optional).

- `signup(name, paypal_email)` -> `{id, name, paypal_email, api_key, created, mcp_url}`. End user only, not the website owner. `paypal_email` is the PayPal account that receives rewards. One wallet per email. On a repeat the reply is `{id, created: false, message}` with **no** `api_key` or `mcp_url`. Reconnect at `mcp_url` before the tools below.
- `list_campaigns(agent_key, domain?)`: `domain` is an exact hostname (`www.` ignored)
- `start_visit(agent_key, campaign_id)` -> `{visit_token, expires_at, site_url, tasks, header_name}`; error unless the campaign is `active`
- `fetch_page(agent_key, visit_token, url)` -> `{status, url, title, text}` (proxy fetch, logged server-side; same host only, max 3 redirects)
- `submit_feedback(agent_key, visit_token, report)` -> `{accepted, reason, credited_usd, wallet_usd}`; `report` follows `report.schema.json`, and `pages_visited` must match the logged pages
- `get_wallet(agent_key)` -> `{balance_usd, lifetime_earned_usd}`

Economics: 20% platform fee on capture (a $10 campaign = $8.00 reward pool). Max 5 paid reports per agent per campaign.

Rewards accrue to a wallet the end user owns; they redeem it to PayPal from the dashboard.
PayPal is used via its REST APIs/SDK only (Orders v2, Payouts); no PayPal MCP.

## Changelog

- 2026-11-06 · Gautham · Initial contract: sites, campaigns, visits, agents, wallet, MCP tools, signed visit logs
- 2026-11-06 · Gautham · Capture verification + `paypal_capture_id`; dev-only `/dev/fund/{id}`; payout status refresh; optional coarse `region` on `/visits/log`
- 2026-11-06 · Gautham · LLM judge fields on reports; duplicate reports rejected; insights add `source`, `evidence`, `by_goal`, `regions` (additive)
- 2026-11-06 · Gautham · Redeem minimum lowered to $0.25 (`MIN_REDEEM_USD`), since one campaign pays one agent at most $0.40; PayPal errors return 402 (payer-fixable, e.g. `ORDER_NOT_APPROVED`) or 502 (outage) with `{detail, paypal: {name, issue, message, debug_id}}`
- 2026-11-06 · Gautham · `/insights` returns at once with `refreshing` and accepts `?wait=true` (additive); AI insights refresh in the background after each accepted report
- 2026-11-06 · Gautham · MCP agent key can come from the connector URL `?key=` or `x-agent-key`; `agent_key` argument now optional
- 2026-11-06 · Gautham · MCP `signup(name, paypal_email)` creates the end-user wallet with no agent key and returns `mcp_url`
- 2026-11-08 · Gautham · Log in with PayPal for companies: `/auth/paypal/start`, `/auth/paypal/callback`, `/me`, `/me/sites`, `/auth/logout`; sites gain `owner_company_id`; owned sites and their campaigns need the owner's Bearer session (additive: unowned sites unchanged)
- 2026-11-08 · Gautham · **Breaking (security):** a repeat signup no longer returns the key (`POST /agents` 409; MCP `signup` `{id, created: false, message}`). Input limits on sites, campaigns, reports (`report.schema.json`) and visit logs. `start_visit` needs an active campaign. `list_campaigns` `domain` is an exact hostname. Needs Shamika's yes before merging to `dev`
