# Status board

Last updated: 2026-11-12 by Shamika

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

Full plan and checklist: `backend/PLAN.md` (milestones M1 to M6). Current milestone: **M3/M4**.

Now:
- [ ] Shamika's review of the dashboard demo pass and the signup 409 contract change is still open (Requests). Gautham asked to land `gautham` on `dev` and `main` anyway
- [ ] PayPal developer dashboard, same sandbox app: Features → enable **Log in with PayPal**, return URLs `https://agentpulse-api.up.railway.app/auth/paypal/callback` and `http://localhost:8000/auth/paypal/callback`, tick Full name + Email (PayPal shows `invalid_redirect_uri` until then)
- [ ] Railway: set `DEV_MODE=1` (D-017 backup; `/health` shows `dev_mode: false`). Never set `ALLOW_PRIVATE_URLS` there. `DASHBOARD_URL` is `https://agentpulse-dashboard-mu.vercel.app`. `CORS_ORIGINS` already includes both Vercel apps and localhost
- [ ] After Vercel: re-seed (`python -m scripts.seed --api https://agentpulse-api.up.railway.app --site-url <store URL>`), give Shamika `AGENTPULSE_SITE_KEY`
- [ ] Connect Claude with `claude_connector_url`, run the `docs/DEMO.md` prompt on the live store, tune tool docstrings
- [ ] Approve one real sandbox order end to end (dashboard button or `python -m scripts.paypal_order_demo`)
- [ ] Full rehearsal on the deploy, twice (PLAN M6), then record the backend shots

Done:
- 2026-11-08: Website registration no longer shows the site key or asks the merchant to save it. A successful register opens the new campaign. The key remains on `POST /sites` for signed visit logs; the demo uses the agent fetch tool
- 2026-11-08: Merchant workspace no longer links MCP setup or the agent wallet. `/agents` and `/connect` redirect home; the old screens stay in those files, unused. Rewards stay in the agent and pay the PayPal email from signup
- 2026-11-08: Landing setup prompt uses `https://agentpulse-api.up.railway.app/mcp`. It tells the agent to install that server, web-search on its own, match results with `list_campaigns`, then `fetch_page` and `submit_feedback`. The server does not scrape the open web
- 2026-11-08: Dashboard demo pass (UI/UX audit, checked in Chrome against a local backend): `/agents` and `/connect` open without company sign-in; `/agents` opens an existing wallet with agent ID + connector URL (the MCP `signup` path) and shows the PayPal batch ID after redeem; landing has a labelled "Copy agent prompt" button, an "Open my wallet" link and visible feature panels; sidebar shows the company name; one sandbox label instead of four; overview hides the intro banner once a campaign exists; campaign page has a back link, evidence links that open the cited report, extracted data as a table and a fail → success timeline; campaign form preselects a single website and checks the backend limits; https-only site URLs; favicon and `app/error.tsx`. `npm run build` passes
- 2026-11-08: Landing and PayPal sign-in show the AgentPulse name and pulse mark. Sign-in has a Back link to `/`.
- 2026-11-08: Dashboard `/` copy matches the product: public MCP URL, PayPal company sign-in, and $0.08 accepted reports. The landing and the workspace are both light, with rose actions. PayPal gold stays on the sign-in button.
- 2026-11-08: Dashboard `/` renders the dev-tool landing (`components/ui/dev-tool-landing-page.tsx`). The code-panel copy button copies `<API>/mcp`. Website owners use "Website sign in", which goes to `/login`. Tailwind utilities are on for that page only (D-022); the workspace CSS is unchanged.
- 2026-11-08: Dashboard company access starts with Log in with PayPal. Unsigned visits to the workspace redirect to `/login`. Website registration no longer asks for an email or works before that session. After PayPal, the app opens `/overview`.
- 2026-11-08: Dashboard `/` is a public landing page. One button copies `<API>/mcp` for an agent, with no account. PayPal sign-in stays the website-owner path. The company overview moved to `/overview`.
- 2026-11-08: Log in with PayPal for companies (D-021): `/auth/paypal/start|callback`, `/me`, `/me/sites`, `/auth/logout`; `Company` and `Session` saved in the same Neon snapshot (no separate dashboard DB); sites created while signed in are private to that company (401/403 for others); 87 tests pass. Dashboard login wired on `gautham` with your OK (see Requests for Shamika's review); checked in Chrome against a local backend with PayPal stubbed: sign in, register a site, see it from a second browser, sign out, cancelled-login message
- 2026-11-08: security audit fixes (`tests/test_security.py`, 76 tests pass): one payment per visit under parallel submits; wallet debited before the payout call and refunded on failure, with a PayPal idempotency key; money changes saved immediately; repeat signup never returns the key; `start_visit` needs a funded campaign; sites must be public https; `fetch_page` blocks private IPs and off-site redirects; input limits on campaigns, reports and visit logs; signup limit uses the last `X-Forwarded-For` hop plus an hourly cap; exact-hostname `list_campaigns` filter; constant-time key checks; expired visits pruned; prompt-injection fences. Root README "AI tools used" and the `docs/DEMO.md` agent prompt written
- 2026-11-06: Railway deploy live at `https://agentpulse-api.up.railway.app` (`/health`: PayPal sandbox configured, `nim`, `postgres`)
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
- 2026-11-12: the campaign page hides the "What to improve" and "Task outcomes" panels until the campaign has a report; with none, the reports section alone explains the next step. Root `npm run build` passes.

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
| Shamika | Gautham | Provide the deployed Railway API URL. After the store has a stable Vercel URL, register it and share `AGENTPULSE_SITE_KEY` privately so hosted signed logging can be verified. | API is live at `https://agentpulse-api.up.railway.app`; waiting for the store URL to seed |
| Shamika | Gautham | User requests PayPal login SDK for the company dashboard. Agree an auth/session API contract and implement secure authorization state, callback/token exchange, and owner access controls; keep server-side PayPal calls in `backend/app/services/paypal.py`. Reference: [PayPal login integration](https://developer.paypal.com/log-in/how-it-works/). | Done 2026-11-08 (D-021); contract in `shared/contracts/api.md` |
| Shamika | Arpana | User requests a company dashboard separate from the ecommerce demo. Existing integration: `POST /sites`, `POST /campaigns`, PayPal order/capture, and campaign reports/insights. | Resolved: user transfers dashboard ownership to Shamika on 2026-11-07 (D-019); frontend implemented |
| Shamika | Gautham | Support the requested registered-website agent flow: exact normalized hostname matching for active funded campaigns (current MCP domain filter uses substring matching), then `start_visit`, logged browsing, and validated feedback/rewards. Keep unregistered/unfunded sites outside the paid flow. Agents must use MCP or sites must send signed logs; registration alone cannot detect arbitrary scrapes. | Done 2026-11-08 on `gautham`: exact hostname match in `list_campaigns`; `start_visit` refuses unfunded campaigns |
| Shamika | Gautham | Agree company authentication and owner-scoped site access for the separate dashboard. Current `POST /sites` accepts an owner email but the contract has no company session, owner-scoped site listing, or domain-verification endpoint. Apply the user's PayPal login SDK preference when implementing authentication. | Done 2026-11-08 (D-021): Log in with PayPal, `/me`, `/me/sites`, owner checks. Domain verification still open |
| Gautham | Shamika | **Please review in the PR:** I wired Log in with PayPal into `apps/dashboard` (D-021, at Gautham's request): `lib/session.ts`, Bearer header in `lib/api.ts`, `/login` + `/login/callback`, `useWorkspace()` gains `company`, `sessionReady`, `signOut` and lists sites from `GET /me/sites` when signed in; top bar shows the account; owner email is automatic when signed in. Signed-out behaviour is unchanged. `npm run build` passes. Your `README.md`/`AGENTS.md` updated to match | Open |
| Gautham | Shamika | **Breaking contract change, needs your yes before the PR to `dev`:** a repeat signup for an existing PayPal email no longer returns the key. `POST /agents` now answers **409** with a `detail` message, and MCP `signup` returns `{id, created: false, message}`. The dashboard already shows `detail`, so the only change needed is copy on `/agents`, e.g. "This email already has a wallet. Use the agent key you saved." Also new: 400/422 for a non-https site URL, budget < $1, reward ≤ 0, more than 2 decimals; `report.schema.json` length limits. See the 2026-11-08 changelog in `shared/contracts/api.md` | Open |
| Gautham | Shamika | **Please review in the PR:** dashboard demo pass on `gautham` (2026-11-08, at Gautham's request; see Gautham's Done list). Behaviour change: `/agents` and `/connect` are public, and `/agents` leads with "Open your wallet" (agent ID + key or connector URL). Your `apps/dashboard/AGENTS.md` updated to match. `npm run build` passes | Open |
| Gautham | Shamika | Audit items in your folders (2026-11-08): `npm audit` reports 1 high and 1 moderate in `next`/`postcss`, so update to the latest Next 15 patch, not 16. Add `app/error.tsx` to the demo store (dashboard done). Vercel deploys are the critical path for the rehearsal | Open |
| Shamika | Gautham + team | Update the consumer ownership header in `shared/contracts/api.md` to Shamika for both frontends after team agreement. The API shape is unchanged. | Requested; shared contract untouched |
| Shamika | Gautham | MCP `fetch_page` fails on sites that redirect the bare domain to `www.` (live 2026-11-12: `https://nytimes.com` returns `the page redirects off the campaign's site`; `amazon.com` and `wikipedia.org` redirect the same way). Agents then cannot submit a report, so those campaigns stay empty in the dashboard. `same_host` in `backend/app/services/visits.py` compares exact hostnames. Suggested fix: treat `www.<host>` and `<host>` as the same site (port check unchanged), the way `list_campaigns` already ignores `www.`. The same live run on `https://www.zenithmedialabs.com` (no redirect) was accepted and credited $0.08. | Fixed on `shamika` 2026-11-12 with Shamika's OK (D-023); Gautham to review in the PR |
