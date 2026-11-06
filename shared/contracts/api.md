# API contract (backend <-> frontends <-> agents)

Base URL: `NEXT_PUBLIC_API_URL` (local `http://localhost:8000`). JSON everywhere.
Owner of implementation: Gautham. Consumers: Arpana (dashboard), Shamika (demo store).

## Sites and campaigns (dashboard)
| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/sites` | `{url, owner_email}` | `{id, url, verify_token, api_key}` (api_key shown once; site keeps it secret) |
| GET | `/sites/{site_id}` | | site |
| POST | `/campaigns` | `{site_id, budget_usd, reward_usd, tasks: [str]}` | campaign (status `draft`) |
| POST | `/campaigns/{id}/paypal/order` | | `{order_id}` for the PayPal JS button |
| POST | `/campaigns/{id}/paypal/capture` | `{order_id}` | campaign (status `active`, balance set) |
| GET | `/campaigns?site_id=` | | `[campaign]` |
| GET | `/campaigns/{id}/insights` | | `{summary, fixes: [{title, detail, count}], stats}` |
| GET | `/campaigns/{id}/reports` | | `[report]` |

## Visits (demo store middleware)
| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/visits/log` | `{visit_token, path, user_agent, ip}` + header `x-agentpulse-site-key` | `{ok}`; 401 without the right key |

The store forwards every request that carries header `x-agentpulse-visit: <token>`. Visits expire after 30 min.

## Agents (dashboard + MCP)
| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/agents` | `{name, paypal_email}` | `{id, api_key}`; one agent per PayPal email |
| GET | `/agents/{id}/wallet` (header `x-agent-key`) | | `{balance_usd, lifetime_earned_usd, credits, payouts}` |
| POST | `/agents/{id}/redeem` (header `x-agent-key`) | | payout (whole balance to the user's PayPal via Payouts, min $0.50) |

## MCP (agents) at `/mcp` (streamable HTTP). Every tool takes `agent_key`.
- `list_campaigns(agent_key, domain?)`
- `start_visit(agent_key, campaign_id)` -> `{visit_token, expires_at, site_url, tasks, header_name}`
- `fetch_page(agent_key, visit_token, url)` -> `{status, url, title, text}` (proxy fetch, logged server-side)
- `submit_feedback(agent_key, visit_token, report)` -> `{accepted, reason, credited_usd, wallet_usd}`; `report` follows `report.schema.json`, and `pages_visited` must match the logged pages
- `get_wallet(agent_key)` -> `{balance_usd, lifetime_earned_usd}`

Economics: 20% platform fee on capture (a $10 campaign = $8.00 reward pool). Max 5 paid reports per agent per campaign.

Rewards accrue to a wallet the end user owns; they redeem it to PayPal from the dashboard.
PayPal is used via its REST APIs/SDK only (Orders v2, Payouts); no PayPal MCP.

## Changelog

- 2026-11-06 · Gautham · Initial contract: sites, campaigns, visits, agents, wallet, MCP tools, signed visit logs
