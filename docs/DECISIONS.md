# Decisions log (append-only)

Last updated: 2026-11-12 by Shamika

Rules: add new entries at the bottom with the next number. Never edit or delete an old entry's text. To reverse one,
add a new entry with `Supersedes D-00X` and set the old one's Status to `Superseded by D-00Y`.

Template:

```
## D-0XX: <title>
Date: YYYY-MM-DD · By: <name> · Status: Accepted
Decision: <one or two sentences>
Why: <one or two sentences>
```

## D-001: Monorepo with one folder per owner
Date: 2026-11-06 · By: Gautham · Status: Superseded by D-019
Decision: `backend/` (Gautham), `apps/demo-store/` (Shamika), `apps/dashboard/` (Arpana), `shared/contracts/` (all).
Why: Three people in parallel with one integration surface (the HTTP contract).

## D-002: Stack
Date: 2026-11-06 · By: Gautham · Status: Accepted
Decision: Next.js on Vercel for frontends; Python FastAPI on Railway for backend and MCP.
Why: Team familiarity and fast hosted deploys.

## D-003: All AI through OpenRouter
Date: 2026-11-06 · By: Gautham · Status: Superseded by D-010
Decision: Every LLM call goes through `backend/app/services/llm.py` using OpenRouter; model set by `OPENROUTER_MODEL`.
Why: One key, swappable models, one place to control prompts and cost.

## D-004: PayPal via REST only, no PayPal MCP
Date: 2026-11-06 · By: Gautham · Status: Accepted
Decision: Orders v2 to fund campaigns, Payouts to redeem wallets, sandbox only.
Why: PayPal's flows are structured; the REST API is enough.

## D-005: User-owned wallet instead of per-report payouts
Date: 2026-11-06 · By: Gautham · Status: Accepted
Decision: Accepted reports credit a wallet owned by the end user, who redeems the whole balance to their PayPal.
Why: The user ultimately owns the money; batching beats per-payout costs on $0.08 rewards.

## D-006: Server-side proof of visit
Date: 2026-11-06 · By: Gautham · Status: Accepted
Decision: Rewards rest only on evidence the server logged: signed site logs or `fetch_page`, matched against `pages_visited`.
Why: Paying for reports invites fake reports.

## D-007: Pin MCP SDK below 2.0
Date: 2026-11-06 · By: Gautham · Status: Accepted
Decision: `mcp>=1.9,<2` using `FastMCP` with streamable HTTP.
Why: 2.x renamed FastMCP and changed APIs; no time to migrate during the hackathon.

## D-008: Economics
Date: 2026-11-06 · By: Gautham · Status: Accepted
Decision: $0.08 default reward, 20% platform fee at capture, $0.50 demo redemption minimum, 5 paid reports per agent per campaign.
Why: Gives a visible business model and limits farming.

## D-009: In-memory storage for the hackathon
Date: 2026-11-06 · By: Gautham · Status: Superseded by D-014, then D-018
Decision: `backend/app/store.py` dicts; seed before demo recording. Postgres only if time allows.
Why: Speed. Railway redeploys wipe data, so the demo must re-seed.

## D-010: NVIDIA NIM as an alternative LLM provider
Date: 2026-11-06 · By: Gautham · Status: Accepted · Supersedes D-003
Decision: `services/llm.py` supports OpenRouter and NVIDIA NIM (both OpenAI-compatible). `LLM_PROVIDER` picks the
primary; if it fails or has no key, the other is used when its key is set. All AI calls still go through `llm.chat()`.
Why: Redundancy during the demo and access to NIM-hosted models.

## D-011: Commits use the human's Git identity only
Date: 2026-11-06 · By: Gautham · Status: Accepted; identity clause superseded by D-012
Decision: Agents may commit without being asked. Commits use the configured Git identity. No `Co-authored-by`, `Claude-Session`, or other AI attribution.
Why: The last commit credited an agent. Authorship stays with the human who owns the repo.

## D-012: This repo commits as gan8-uw
Date: 2026-11-06 · By: Gautham · Status: Accepted for the `gautham` branch · Supersedes the identity clause of D-011
Decision: Commits in this repo use `gan8-uw` `<gan8@uw.edu>`. `gh` uses the `gan8-uw` account. Global Git config stays unchanged. D-011's ban on AI attribution still applies.
Why: The GitHub repo is `gan8-uw/agentpulse`. Other configured identities were attaching commits to a different person.

## D-013: One branch per person, no direct commits to dev or main
Date: 2026-11-06 · By: Gautham · Status: Accepted · Supersedes D-012 for `shamika` and `arpana`
Decision: Gautham commits only on `gautham` as `gan8-uw`. Shamika commits only on `shamika` (`shamika-tissera`). Arpana commits only on `arpana`, with her own Git identity. `dev` accepts pull requests from those three branches only. `main` accepts pull requests from `dev` only. No force-push of `main` or `dev`.
Why: The repo has a shared `dev` branch and one branch per person. Direct commits to `main` bypassed the other owners.

## D-014: JSON snapshot persistence instead of a database
Date: 2026-11-06 · By: Gautham · Status: Kept as the fallback when DATABASE_URL is empty · Superseded by D-018
Decision: Keep the in-memory store, and when `STATE_FILE` is set, load it at startup and save it every 5 seconds and on shutdown (atomic write). On Railway, the file lives on a volume at `/data`.
Why: Redeploys no longer wipe the demo, without adding Postgres this close to the deadline.

## D-015: Redeem minimum $0.25, configurable
Date: 2026-11-06 · By: Gautham · Status: Accepted · Changes the $0.50 demo minimum in D-008
Decision: `MIN_REDEEM_USD` defaults to $0.25. A test enforces that it stays at or below what one campaign can pay one agent (5 × $0.08 = $0.40).
Why: The sandbox run showed a user who did one campaign could never cash out under a $0.50 minimum.

## D-016: NIM models: fast judge, smart insights, reasoning off
Date: 2026-11-06 · By: Gautham · Status: Accepted
Decision: Default NIM models are `nvidia/nemotron-3.5-bolt-e4b` for the report judge (~1s) and `deepseek-ai/deepseek-v4.1-flash` for owner insights (~10-25s), with reasoning turned off (`chat_template_kwargs.thinking=false`). Insights are cached per campaign and refreshed in the background, so `GET /insights` never waits on the LLM.
Why: `meta/llama-3.3-70b-instruct` reached end of life on 2026-08-26 (HTTP 410). Reasoning models took 18-40s per call, too slow for per-report judging and page loads.

## D-017: Scope is the sandbox hackathon demo
Date: 2026-11-06 · By: Gautham · Status: Accepted · Changes D-009's "off on the demo deploy" for DEV_MODE
Decision: Build only what makes the sandbox demo reliable. The demo deploy keeps `DEV_MODE=1` so `/dev/fund` is a backup if PayPal approval fails on camera. Production concerns (KYC, live PayPal, money-transmitter rules, scaling) stay out of scope. MCP auth uses the agent key in the connector URL so Claude needs only a URL.
Why: Only hackathon workability in sandbox matters.

## D-018: Neon Postgres is the store when DATABASE_URL is set
Date: 2026-11-06 · By: Gautham · Status: Accepted · Supersedes D-014
Decision: The routers still mutate the dicts in `store.py`. When `DATABASE_URL` is set, startup loads one `app_state` JSON snapshot from Neon and a 5-second timer writes it back. `STATE_FILE` is used only when `DATABASE_URL` is empty. The app uses the pooled URL and turns prepared statements off. `/health` reports `persistence: postgres`.
Why: A Railway redeploy wipes memory, and a volume is another thing to mount. The Neon project is already there.

## D-019: Shamika owns the company dashboard
Date: 2026-11-07 · By: Shamika · Status: Accepted · Supersedes D-001
Decision: At Shamika's explicit direction, `apps/dashboard/` transfers to Shamika alongside `apps/demo-store/`.
`backend/` stays with Gautham and `shared/contracts/` remains shared. The root `AGENTS.md` ownership table and
folder boundary rule reflect this transfer. Work lands through Shamika's branch under D-013.
Why: Shamika is building the separate company portal for registering websites and reviewing agent feedback.

## D-020: Dashboard PayPal Checkout and local sandbox workspace
Date: 2026-11-07 · By: Shamika · Status: Accepted
Decision: Add `@paypal/react-paypal-js` 8.x to `apps/dashboard/` for the documented Checkout button. Funding and
capture still use the backend contract. Until company authentication and owner-scoped site listing exist, the
dashboard remembers only site IDs in this browser and labels the workspace as unauthenticated sandbox access.
Site keys are shown once and never persisted by the dashboard. PayPal login remains pending its backend contract.
Why: Complete the existing prototype integration without inventing auth endpoints or presenting browser storage as company authentication.

## D-021: Companies sign in with PayPal; sessions live in the Neon store
Date: 2026-11-08 · By: Gautham · Status: Accepted · Updates D-020 ("PayPal login remains pending")
Decision: The dashboard signs companies in with Log in with PayPal (Identity API), using the same sandbox app
(client ID and secret) as Checkout and Payouts. The backend runs the OAuth flow, keeps `Company` and `Session` in
`store.py` (so they are saved in the same Neon snapshot as everything else, no separate dashboard database), and
returns a bearer token to `<DASHBOARD_URL>/login/callback` in the URL fragment. Only the token's SHA-256 is stored.
Sites created while signed in belong to that company, and only its session can manage them. Unowned sites keep working
for the seed script. At Gautham's request, with D-019 noted, Gautham wired the dashboard login on the `gautham` branch;
Shamika reviews it in the PR.
Why: Shamika asked for PayPal login and owner-scoped access (STATUS Requests). A bearer token works across the
Vercel and Railway domains, where third-party cookies are blocked. One PayPal app keeps setup to one place.

## D-022: Dashboard landing uses Tailwind utilities
Date: 2026-11-08 · By: Gautham · Status: Accepted
Decision: `apps/dashboard` adds `tailwindcss` 4, `@tailwindcss/postcss`, `postcss`, `framer-motion`, and `lucide-react`.
Tailwind theme and utilities load from `app/globals.css`. Preflight stays off. The existing dashboard CSS sits in
`@layer base`, so workspace styles keep working and landing utilities can override them. Shared UI for that landing
lives in `components/ui` (`@/components/ui`).
Why: The public home page is a Tailwind component. The company workspace was already styled without Tailwind, and a
preflight reset would restyle it.

## D-023: Shamika patches the MCP www redirect check in `backend/`
Date: 2026-11-12 · By: Shamika · Status: Accepted
Decision: As a one-time exception to the folder ownership rule, the `shamika` branch changes `same_host` in
`backend/app/services/visits.py` so `www.<host>` and `<host>` count as the same site. The port check stays. A test in
`backend/tests/test_security.py` covers it. Gautham reviews it in the pull request to `dev`.
Why: MCP `fetch_page` refused sites that redirect the bare domain to `www.` (for example `https://nytimes.com`), so
agents could not report on those campaigns. The fix was needed before the Nov 12 deadline.
