# Status board

Last updated: 2026-11-06 by Gautham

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

## Shamika: demo store

Now:
- [ ] Style the store; add 6 to 8 products with real-looking details
- [ ] schema.org `Product` JSON-LD on product pages
- [ ] `/returns` page behind the `DEMO_FIXED=1` env flag (the "fix" step in the demo)

Next:
- [ ] Deploy to Vercel; register the site against the backend; set `AGENTPULSE_SITE_KEY`

Done:
- (none yet)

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
| Gautham | Arpana | End-user signup is also MCP `signup` (no key). `POST /agents` is unchanged. No dashboard change required. | noted |
