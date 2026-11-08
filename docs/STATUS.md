# Status board

Last updated: 2026-11-07 by Shamika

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
- [ ] PayPal sandbox app + 3 sandbox accounts; `python -m scripts.paypal_check` green
- [ ] OpenRouter and/or NVIDIA NIM keys; `LLM_PROVIDER` set
- [ ] Deploy to Railway; post the API URL here

Next (M2): sandbox order round trip (`python -m scripts.paypal_order_demo`), client ID to Arpana, CORS for Vercel URLs

Done:
- 2026-11-06: scaffold, REST API, MCP tools, wallet, trust checks, LLM client (OpenRouter + NIM), docs, tests
- 2026-11-06: LLM judge (fails open), duplicate detection, insights with evidence + `by_goal` timeline (Arpana: new fields in `/insights`)
- 2026-11-06: capture verification (P0), `/dev/fund` for Arpana (run backend with `DEV_MODE=1`), seed/PayPal scripts, payout refresh, region

## Shamika: demo store

Now:
- [ ] Deploy to Vercel; register the deployed site against the backend; set `AGENTPULSE_SITE_KEY`. Waiting for Vercel access/project and Gautham's Railway API URL. No Vercel project or CLI login is configured locally; Vercel connection requested. Deployment steps are in `apps/demo-store/README.md`.
- [ ] Company dashboard requested on 2026-11-07. Existing scaffold belongs to Arpana; scope confirmation pending. Registration, agent domain matching, and company auth requests are recorded below.

Done:
- 2026-11-06: styled responsive Summit Gear store with eight detailed products, local vector illustrations, shipping information, and product metadata.
- 2026-11-06: schema.org `Product` JSON-LD derived from the visible catalog prices and specifications.
- 2026-11-06: `/returns` and its links appear only for `DEMO_FIXED=1`; unset and `true` both keep the 404 and hide policy content. Request-time rendering supports the fix after a restart/redeploy.
- 2026-11-06: signed middleware logging preserved; only optional country forwarded, no IP. Site registered and key configured in ignored local environment for verification.
- 2026-11-06: root `npm run build` passes. Desktop, 390px, and 320px browser checks pass with no overflow or browser errors; product text is readable without JavaScript. Added repeatable HTTP checks in `apps/demo-store/scripts/check-store.mjs`.
- 2026-11-06: real local FastAPI/MCP integration passes (Python 3.12): signed direct visits support accepted fail/success reports before/after the fix, each credits $0.08; bad site keys, unlogged pages, and report replays are rejected. MCP `fetch_page` reads product content. PayPal funding/payout and hosted integration are not tested in this session; funding uses the existing local dev route.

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
| | | | |
| Shamika | Gautham | Provide the deployed Railway API URL. After the store has a stable Vercel URL, register it and share `AGENTPULSE_SITE_KEY` privately so hosted signed logging can be verified. | Waiting for hosted API and store URL |
| Shamika | Gautham + Arpana | User requests PayPal login SDK. Add sandbox Log in with PayPal to the intended login surface and agree an auth/session API contract; keep server-side PayPal calls in `backend/app/services/paypal.py`. Current contract has no auth endpoints, so the store does not invent them. Reference: [PayPal login integration](https://developer.paypal.com/log-in/how-it-works/). Login placement awaits user clarification. | Requested; no auth implementation in Shamika's scope |
| Shamika | Arpana | User requests a company dashboard separate from the ecommerce demo. Complete the existing `apps/dashboard` scaffold with website registration, campaign funding, and per-site reports/insights. Existing integration: `POST /sites`, `POST /campaigns`, PayPal order/capture, and campaign reports/insights. | Requested 2026-11-07; awaiting permission to expand this session into Arpana's folder |
| Shamika | Gautham | Support the requested registered-website agent flow: exact normalized hostname matching for active funded campaigns (current MCP domain filter uses substring matching), then `start_visit`, logged browsing, and validated feedback/rewards. Keep unregistered/unfunded sites outside the paid flow. Agents must use MCP or sites must send signed logs; registration alone cannot detect arbitrary scrapes. | Requested 2026-11-07; backend ownership retained |
| Shamika | Gautham + Arpana | Agree company authentication and owner-scoped site access for the separate dashboard. Current `POST /sites` accepts an owner email but the contract has no company session, owner-scoped site listing, or domain-verification endpoint. Apply the user's PayPal login SDK preference when implementing authentication. | Contract agreement needed; no new endpoints invented |
