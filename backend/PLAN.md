# backend/PLAN.md: Gautham's build plan

Owner: Gautham · Last updated: 2026-11-06 by Gautham
Scope: `backend/` (FastAPI API, MCP server, PayPal, LLM). Deadline: **Thu Nov 12, 12:00pm PT**.

How to use this file: work top to bottom. Tick a box only when its "Done when" is true. A milestone (M1 to M6) is
passed only when every box in its **Gate** is ticked. At the end of each session, copy the current milestone's open
items into your section of `docs/STATUS.md`. Agents: follow root `AGENTS.md`; the plan is the to-do list, not permission
to edit other folders.

## Where things stand (Fri Nov 6, 2:15pm)

Focus: sandbox demo only (D-017). Claude connects with just a URL (`?key=` in the MCP URL), verified live with the official MCP client.


LLM live on NVIDIA NIM (D-016): judge passed honest reports (0.6-0.8) and rejected a junk one (0.3, invented CEO email) in ~0.8s; AI insights produced 3 specific fixes with evidence; `/insights` always answers in <30ms.


Verified against **real PayPal sandbox** (local backend): OAuth token; Orders v2 create (capture correctly refused as `ORDER_NOT_APPROVED` until a buyer approves); Payouts end to end (PENDING → PROCESSING → SUCCESS, wallet zeroed). Verified with a **real MCP client** against the real demo store: list → start_visit → fetch_page → submit → wallet, 4 reports, insights rank "returns policy" #1, then a real sandbox payout of $0.32. Run it yourself: see `scripts/e2e_agent.py`.

Previous:

Already done and tested (`pytest -q`, 35 passing): REST API, MCP tools (`list_campaigns`, `start_visit`, `fetch_page`,
`submit_feedback`, `get_wallet`), wallet ledger, trust checks, PayPal client code (untested against sandbox),
OpenRouter + NIM client with fallback (untested with real keys). Code for every M1 to M4 task that doesn't need your accounts: capture verification, `/dev/fund`, scripts, payout refresh, region, redeem tests, LLM judge, duplicate detection, insights with evidence and per-goal timeline (M5 code), rate limits, state snapshot (`STATE_FILE`), `/health` config status (M6 code).

Not done (needs you): PayPal sandbox app + accounts, LLM keys, GitHub push, Railway deploy, real agent runs.

## Milestones at a glance

| # | Milestone | Target | Unblocks |
| --- | --- | --- | --- |
| M1 | Accounts, keys, deployed API | Fri night | Arpana and Shamika can code against a real URL |
| M2 | Campaign funding works in sandbox | Sat Nov 7 | Arpana's PayPal button |
| M3 | A real agent completes a visit through MCP | Sun Nov 8 | Demo story |
| M4 | **Full loop end to end on deployed stack** | Mon Nov 9 | Everything after this is polish |
| M5 | AI layer: report judge + useful insights | Tue Nov 10 | "Meaningful AI" judging criterion |
| M6 | Hardened, seeded, documented, recorded | Wed Nov 11 | Submission Thu morning |

## Team handoffs I owe (deadlines matter more than my own tasks)

| To | What | By |
| --- | --- | --- |
| Shamika + Arpana | Deployed API URL in `docs/STATUS.md` | Fri night |
| Arpana | `POST /dev/fund` so she can build pages without PayPal (done; needs the deploy with `DEV_MODE=1`) | Fri night |
| Arpana | PayPal order + capture endpoints working in sandbox, plus the sandbox client ID | Sat 2pm |
| Shamika | Site registered against the deployed API, plus its `AGENTPULSE_SITE_KEY` (send privately) | As soon as her store has a Vercel URL |
| Both | Contract freeze: no breaking API changes after this | Mon night |

---

## M1: Accounts, keys, deployed API (Fri night)

- [ ] **Push repo to GitHub (public)**, add Shamika and Arpana as collaborators.
  Done when: both can clone and see `AGENTS.md`.
- [ ] **PayPal developer setup** at developer.paypal.com (sandbox):
  - [ ] Create a REST app; copy client ID + secret into `backend/.env`
  - [ ] Check the app has the Payouts feature turned on
  - [ ] Three sandbox accounts: **platform business** (the app's account: receives campaign money, sends payouts),
        **owner personal** (pays for campaigns), **agent-user personal** (wallet owner, receives payouts)
  - [ ] Note all three logins in a private note, **not** in the repo
  Done when: `scripts/paypal_check.py` (below) prints an access token.
- [x] **Write `backend/scripts/paypal_check.py`**: gets an OAuth token and prints the platform account balance or a
      success message. Done when: it runs green locally. *(Code done: `python -m scripts.paypal_check`; needs your keys to go green.)*
- [ ] **LLM keys**: OpenRouter and/or NVIDIA NIM key in `.env`; set `LLM_PROVIDER`.
  Done when: `python -c "import asyncio; from app.services import llm; print(asyncio.run(llm.chat('say ok')))"` prints a reply.
- [x] **Dev-only funding endpoint** `POST /dev/fund/{campaign_id}`: marks a campaign active with the pool
      (budget × 0.8). Only exists when `DEV_MODE=1`, and is off on the demo deploy. Add it to `api.md` marked "dev only".
  Done when: test passes with `DEV_MODE=1`, and the route returns 404 without it.
- [ ] **Deploy to Railway**: service from GitHub, Root Directory `backend`, env vars set, `/health` green.
  Done when: `https://<railway-url>/docs` loads and `<railway-url>/mcp` answers `tools/list`.
- [ ] Post the API URL in `docs/STATUS.md`.

**Gate M1:** [ ] Railway `/health` ok · [x] PayPal token ok · [x] LLM reply ok · [ ] teammates have the URL

---

## M2: Campaign funding in sandbox (Sat)

- [x] **P0 security fix in `routers/campaigns.py` capture:** today any `order_id` can activate any campaign. Before capturing, require
      `order_id == campaign.paypal_order_id`; after capturing, check status `COMPLETED`, currency `USD`, amount equal to `budget_usd`,
      and `reference_id` equal to the campaign ID. Return 409 if the campaign is already active (makes capture idempotent).
  Done when: tests cover wrong order, wrong amount and double capture (PayPal calls mocked).
- [x] **Sandbox round trip script** `scripts/paypal_order_demo.py`: create campaign, then order, print the approve link,
      wait for Enter, then capture. Done when: you approve as **owner personal** in the browser and the campaign goes `active` with $8.00. *(Code done; the box under Gate M2 needs the real sandbox run.)*
- [x] Store the capture ID on the campaign (`paypal_capture_id`) for the audit trail and the demo screen.
- [ ] Give Arpana the sandbox client ID (public) for `NEXT_PUBLIC_PAYPAL_CLIENT_ID`.
- [ ] Set `CORS_ORIGINS` on Railway to include Arpana's and Shamika's Vercel preview URLs.

**Gate M2:** [ ] campaign funded through a real sandbox approval · [ ] capture checks tested · [ ] Arpana's button works against Railway

---

## M3: Real agent through MCP (Sun)

- [ ] **Connect a real MCP client** (Claude Desktop or Claude Code) to `<railway-url>/mcp`.
  Done when: the agent lists the 5 tools.
- [ ] **Tune tool docstrings** (agents read them): say when to call each tool, the 30-minute expiry, that `pages_visited`
      must be the URLs fetched, and to describe the goal without personal data. Re-run with the agent and fix anything it gets wrong.
- [x] **Agent prompt for the demo** in `docs/DEMO.md` (one paragraph the user types).
- [ ] **`fetch_page` against Shamika's deployed store**: readable text, title, nothing broken by the HTML stripping.
      If the text is poor, switch to a better extractor (e.g. `selectolax`; log it in `DECISIONS.md`).
- [x] **Seed script** `scripts/seed.py --api <url>`: registers the store site, a campaign with tasks
      ("Find the returns policy", "Compare the two cheapest products"), and an agent. Prints the site key and agent key.
      Uses `/dev/fund` locally, a real PayPal capture otherwise.
- [x] Region: accept an optional coarse `region` on `/visits/log` (Shamika can pass Vercel's country header) and store it on the visit. Never store IP.

**Gate M3:** [ ] agent finds a campaign, browses with `fetch_page`, and gets a report accepted on the deployed stack · [ ] seed script works

---

## M4: Full loop end to end (Mon), the most important day

- [x] **Redeem in sandbox:** agent-user personal account receives the payout; the platform business account has enough sandbox balance.
- [x] **Payout status refresh:** `GET /v1/payments/payouts/{batch_id}` in `services/paypal.py`; endpoint
      `POST /agents/{id}/payouts/{payout_id}/refresh` (or refresh on wallet GET). Done when: the status moves PENDING to SUCCESS in the UI.
- [ ] **Run the whole loop on deployed URLs** with Arpana and Shamika: fund, then agent visit, then report, then wallet, then insights, then redeem.
      Write down every bug in `docs/STATUS.md` with an owner.
- [ ] **Contract freeze**: post "no breaking changes" in STATUS; additive only after this.
- [x] Tests for redeem (mocked PayPal): success zeroes the wallet; failure leaves it untouched; below minimum returns 400.

**Gate M4:** [ ] one complete loop done by a teammate without your help · [ ] payout visible in the sandbox account · [ ] `pytest -q` green

---

## M5: AI layer (Tue)

- [x] **LLM report judge** in `services/rewards.py`: make `_check` async; after the rule checks, call
      `llm.chat(json_mode=True)` with the report plus the text of the logged pages; it returns `{score: 0..1, reason}`.
      Reject below 0.5. **Fail open** (accept, flag `judge: "skipped"`) if no LLM is available, so the demo never blocks.
  Done when: tests with a stubbed LLM cover accept, reject and skipped.
- [x] **Duplicate detection:** hash of the normalised (goal, missing items, outcome) per agent per campaign; reject exact repeats.
- [x] **Better insights:** group reports by task; for each task show outcome counts **over time**, so the demo's fail-to-success flip shows;
      the LLM ranks fixes with evidence (which reports, which pages).
- [x] Prompt text lives in one place (`services/prompts.py`) so it's easy to tune.
- [x] Write the "AI tools used" paragraph for Devpost (OpenRouter/NIM models, what each prompt does, MCP). Root `README.md`.

**Gate M5:** [ ] a junk report gets rejected by the judge live · [ ] insights rank "returns policy" #1 with evidence · [ ] after the fix, the task shows the flip

---

## M6: Demo-ready in sandbox (Wed) → submit Thu

Scope is the sandbox hackathon demo only (D-017). Production hardening is out.

- [x] Agent key in the MCP URL (`?key=`) so the Claude connector needs only a URL
- [x] `DEV_MODE=1` stays on for the demo: `/dev/fund` is the backup if PayPal approval fails on camera
- [x] `STATE_FILE` snapshot so a redeploy doesn't wipe the seeded demo
- [ ] Deploy to Railway (volume at `/data`), run `python -m scripts.seed --api <railway-url> --site-url <store-url>`, give Shamika the site key
- [ ] Add the printed `claude_connector_url` as a custom connector in Claude; ask "Find the returns policy on Summit Gear"
- [ ] Approve one real sandbox order end to end (Arpana's button or `scripts.paypal_order_demo`)
- [ ] Full rehearsal: fund → agent run → insights → Shamika sets `DEMO_FIXED=1` → agent re-run shows success → redeem → payout SUCCESS
- [ ] Record backend segments (Claude agent run, PayPal sandbox payout screen)
- [ ] **Thu before 11am PT:** smoke-run the loop on the deploy, submit on Devpost (repo URL, video, hosted URL, AI description)

**Gate M6:** [ ] rehearsal passes twice in a row on the deploy · [ ] video uploaded · [ ] submitted

---

## Cut list (drop in this order if behind)

All cut-list items are already built. If time is short, skip the Railway volume and re-run `scripts/seed.py` after each deploy.

Never cut: capture verification (M2), the full loop (M4), the LLM judge or insights (M5, the AI criterion).
