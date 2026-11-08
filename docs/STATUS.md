# Status board

Last updated: 2026-11-08 by Gautham

Rules: edit **only your own section** at the end of each session. Anyone may add to "Requests". Move finished items
to Done with the date. Keep it short.

## Timeline

| Day | Goal |
| --- | --- |
| Fri Nov 6 | Repo, contracts, PayPal sandbox apps, store skeleton |
| Sat Nov 7 | Campaign funding with the PayPal button; store middleware live |
| Sun Nov 8 | MCP tools used by a real agent; report submission |
| Mon Nov 9 | **Full loop working end to end** (fund, visit, report, wallet, redeem) |
| Tue Nov 10 | Dashboard insights, LLM judge, fix-and-rerun |
| Wed Nov 11 | Deploy, seed script, README polish, record + upload video |
| Thu Nov 12 | Submit on Devpost **before 12:00pm PT** |

## Gautham: backend, MCP, PayPal

Full plan and checklist: `backend/PLAN.md` (milestones M1 to M6). Current milestone: **M1**.

Now (M1):
- [ ] Push repo to GitHub, add Shamika and Arpana
- [x] PayPal sandbox app; `python -m scripts.paypal_check` green
- [ ] Approve one real sandbox order as the owner personal account (`python -m scripts.paypal_order_demo`)
- [x] NVIDIA NIM key; `LLM_PROVIDER=nim`
- [ ] Deploy to Railway following `backend/README.md` → Deploy; check `/health`; post the API URL here

Next (M2): sandbox order round trip (`python -m scripts.paypal_order_demo`), client ID to Arpana, CORS for Vercel URLs

Done:
- 2026-11-06: Neon Postgres snapshot (`DATABASE_URL`, pooled). `/health` reports `persistence: postgres`. `STATE_FILE` remains the fallback
- 2026-11-06: scaffold, REST API, MCP tools, wallet, trust checks, LLM client (OpenRouter + NIM), docs, tests
- 2026-11-06: end users sign up on MCP with `signup` (no key); reconnect at the returned `mcp_url`. Website signup stays `POST /sites`
- 2026-11-06: deploy-ready: Dockerfile build, pinned deps (clean 3.11 install passes 40 tests), `/mcp` no-redirect fix, `--proxy-headers`
- 2026-11-06: scope is the sandbox demo (D-017); Claude connector needs only `<api>/mcp/?key=<agent key>`; `/dev/fund` stays on as a PayPal backup
- 2026-11-06: AI live on NVIDIA NIM (judge ~1s, insights in background). Arpana: `/insights` now has `refreshing`; poll every 5s while it's true
- 2026-11-06: real sandbox verified: Orders create, Payouts SUCCESS; full agent loop over a real MCP client against the local demo store (`scripts/e2e_agent.py`); PayPal errors now 402/502 with debug_id; redeem minimum $0.25 (D-015; Arpana: show the minimum from the 400 message)
- 2026-11-06: rate limits (429 / MCP tool error), `STATE_FILE` snapshot persistence, `/health` shows config status
- 2026-11-06: LLM judge (fails open), duplicate detection, insights with evidence + `by_goal` timeline (Arpana: new fields in `/insights`)
- 2026-11-06: capture verification (P0), `/dev/fund` for Arpana (run backend with `DEV_MODE=1`), seed/PayPal scripts, payout refresh, region

## Shamika: demo store and company dashboard

Now:
- [ ] Deploy to Vercel; register the deployed site against the backend; set `AGENTPULSE_SITE_KEY`. Waiting for Vercel access/project and Gautham's Railway API URL. No Vercel project or CLI login is configured locally; Vercel connection requested. Deployment steps are in `apps/demo-store/README.md`.
- [ ] Deploy the company dashboard when Vercel access and the backend URL are available; verify PayPal sandbox funding and payout with configured credentials.
- [ ] Connect PayPal company login after Gautham provides the agreed auth/session contract. Domain verification, owner-scoped access, and exact domain matching remain backend requests.

Done:
- 2026-11-06: styled responsive Summit Gear store with eight detailed products, local vector illustrations, shipping information, and product metadata.
- 2026-11-06: schema.org `Product` JSON-LD derived from the visible catalog prices and specifications.
- 2026-11-06: `/returns` and its links appear only for `DEMO_FIXED=1`; unset and `true` both keep the 404 and hide policy content. Request-time rendering supports the fix after a restart/redeploy.
- 2026-11-06: signed middleware logging preserved; only optional country forwarded, no IP. Site registered and key configured in ignored local environment for verification.
- 2026-11-06: root `npm run build` passes. Desktop, 390px, and 320px browser checks pass with no overflow or browser errors; product text is readable without JavaScript. Added repeatable HTTP checks in `apps/demo-store/scripts/check-store.mjs`.
- 2026-11-06: real local FastAPI/MCP integration passes (Python 3.12): signed direct visits support accepted fail/success reports before/after the fix, each credits $0.08; bad site keys, unlogged pages, and report replays are rejected. MCP `fetch_page` reads product content. PayPal funding/payout and hosted integration are not tested in this session; funding uses the existing local dev route.
- 2026-11-07: Shamika explicitly takes ownership of `apps/dashboard/`; root ownership rules and D-019 record the transfer. The Arpana checklist below is retained as historical content.
- 2026-11-07: company portal implements website registration with one-time site keys, browser-local website shortcuts, campaign creation and PayPal Checkout integration, reports/insights with evidence and goal history, and agent setup/wallet/redemption UI. Company login clearly remains unavailable; no simulated auth or invented endpoints.
- 2026-11-07: real local integration registers a non-ecommerce company documentation site, creates and dev-funds a campaign, discovers it through MCP, and accepts two fetched-page reports for a $0.16 wallet balance. PayPal credentials are absent, so no sandbox Checkout capture or payout is claimed as tested.
- 2026-11-07: dashboard follows the newer contract on `gautham` (not yet in `dev`): campaign insights poll every 5 seconds while `refreshing` is true; redeem no longer hardcodes $0.50 and shows the backend's minimum message; PayPal errors append `paypal.debug_id` when present; the agent page copies the Claude connector URL `<api>/mcp/?key=<agent key>` with the key masked; the integration guide describes MCP `signup`. Verified against `origin/gautham` run locally (`DEV_MODE=1`, no PayPal or LLM keys): MCP `signup`, three accepted reports and one duplicate rejection, $0.24 wallet, redeem 400 `wallet below $0.25 minimum`, PayPal order 502 `PayPal: invalid_client`. The connector URL and `signup` need that backend; older backends ignore `?key=`. No browser check this session; `refreshing: true` polling is not exercised because no LLM key was set.
- 2026-11-07: root `npm run build` passes. Browser checks cover registration, URL normalization, one-time key handling, form validation, draft creation, wallet reload, report metrics/evidence/filtering, duplicate and missing-site states, and ten routes at 1440px, 390px, and 320px without overflow or browser errors.

## Arpana: dashboard

Now:
- [ ] `/campaigns/new`: site signup, then campaign form, then PayPal button (fund)
- [ ] `/campaigns/[id]`: stats, ranked fixes, reports feed

Next:
- [ ] `/agents`: register, show agent key + MCP config, wallet balance, Redeem button
- [ ] Deploy to Vercel

Done:
- (none yet)

## Requests (cross-folder; anyone adds, the owner resolves)

| From | To | Request | Status |
| --- | --- | --- | --- |
| Gautham | Shamika | End-user signup is also MCP `signup` (no key). `POST /agents` is unchanged. No dashboard change required. | noted |
| Shamika | Gautham | Provide the deployed Railway API URL. After the store has a stable Vercel URL, register it and share `AGENTPULSE_SITE_KEY` privately so hosted signed logging can be verified. | Waiting for hosted API and store URL; API is `https://agentpulse-api.up.railway.app` |
| Shamika | Gautham | User requests PayPal login SDK for the company dashboard. Agree an auth/session API contract and implement secure authorization state, callback/token exchange, and owner access controls; keep server-side PayPal calls in `backend/app/services/paypal.py`. Reference: [PayPal login integration](https://developer.paypal.com/log-in/how-it-works/). | Frontend owner is now Shamika; `/login` shows unavailable until the backend contract exists |
| Shamika | Arpana | User requests a company dashboard separate from the ecommerce demo. Existing integration: `POST /sites`, `POST /campaigns`, PayPal order/capture, and campaign reports/insights. | Resolved: user transfers dashboard ownership to Shamika on 2026-11-07 (D-019); frontend implemented |
| Shamika | Gautham | Support the requested registered-website agent flow: exact normalized hostname matching for active funded campaigns (current MCP domain filter uses substring matching), then `start_visit`, logged browsing, and validated feedback/rewards. Keep unregistered/unfunded sites outside the paid flow. Agents must use MCP or sites must send signed logs; registration alone cannot detect arbitrary scrapes. | Requested 2026-11-07; backend ownership retained |
| Shamika | Gautham | Agree company authentication and owner-scoped site access for the separate dashboard. Current `POST /sites` accepts an owner email but the contract has no company session, owner-scoped site listing, or domain-verification endpoint. Apply the user's PayPal login SDK preference when implementing authentication. | Contract agreement needed; no new endpoints invented |
| Shamika | Gautham + team | Update the consumer ownership header in `shared/contracts/api.md` to Shamika for both frontends after team agreement. The API shape is unchanged. | Requested; shared contract untouched |
