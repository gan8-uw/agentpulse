# AGENTS.md: rules for AI agents and humans working in this repo

> Single source of truth for how to work here. Claude Code (`CLAUDE.md`), Cursor (`.cursor/rules/`),
> GitHub Copilot (`.github/copilot-instructions.md`) and Codex all point to this file.
> Last updated: 2026-11-07 by Shamika

## 1. What we are building (30-second version)

**AgentPulse** reverses the payment flow for AI agents. Websites pay agents micro-rewards (default $0.08,
via PayPal) for a structured report on each visit: what the user wanted, what the agent extracted, what was
missing, and whether the task worked. Site owners get AI-discovery analytics (SEO/AEO). Rewards build up in a
wallet the **end user** owns and are redeemed to their own PayPal account.

Hackathon: PayPal AI Hackathon on Devpost. **Deadline: Thu Nov 12, 2026, 12:00pm PT.**
Requirements: working prototype, public repo with license, run instructions or hosted URL, YouTube demo < 3 min,
meaningful use of PayPal **and** AI.

## 2. Read in this order before you change anything

1. This file
2. `docs/PRODUCT.md`: the idea, users, economics, what is in and out of scope
3. `docs/ARCHITECTURE.md`: components, data model, flows, security model
4. `shared/contracts/api.md` and `shared/contracts/report.schema.json`: the only integration surface
5. `docs/DECISIONS.md`: decisions already made (do not re-open them silently)
6. `docs/STATUS.md`: who is doing what right now
7. The `AGENTS.md` inside the folder you are working in

## 3. Ownership and boundaries

| Folder | Owner | Stack | Deploys to | Folder guide |
| --- | --- | --- | --- | --- |
| `backend/` | Gautham | Python 3.11, FastAPI, MCP (`mcp<2`) | Railway | `backend/AGENTS.md` |
| `apps/demo-store/` | Shamika | Next.js 15 (App Router), TypeScript | Vercel | `apps/demo-store/AGENTS.md` |
| `apps/dashboard/` | Shamika | Next.js 15 (App Router), TypeScript | Vercel | `apps/dashboard/AGENTS.md` |
| `shared/contracts/` | All three | Markdown, JSON Schema | n/a | `shared/contracts/AGENTS.md` |
| `docs/`, root files | All three | Markdown | n/a | Section 8 below |

**Rules for agents:**
- Only edit files inside the folder of the person you are working for. Ask your human which folder that is if it's unclear.
- Need a change in someone else's folder? **Do not make it.** Write the request in `docs/STATUS.md` under
  "Requests" (who, what, why) and tell your human.
- The frontends talk to the backend **only** through endpoints listed in `shared/contracts/api.md`.
  If an endpoint you need is missing, request it; do not invent it in frontend code.

## 4. Hard rules (never break these)

1. **PayPal is sandbox-only** and is called **only** from `backend/app/services/paypal.py` (REST API: Orders v2, Payouts).
   No PayPal MCP. Frontends only load the PayPal JS SDK button with the public sandbox client ID.
2. **All AI calls go through `backend/app/services/llm.py`** (`llm.chat()`), which uses OpenRouter or NVIDIA NIM with
   automatic fallback. Do not add LLM SDKs, call a provider directly, or call models from the frontends.
3. **Secrets live in env vars only.** Never commit `.env`, `.env.local`, keys, tokens or real emails.
   Anything prefixed `NEXT_PUBLIC_` is public. Never put a secret there.
4. **Money math:** dollars as floats rounded to 2 decimals with `round(x, 2)` at every write. Never pay out without
   going through `services/rewards.py`.
5. **Trust rules stay on:** signed visit logs (`x-agentpulse-site-key`), `pages_visited` must match server logs,
   agent auth via `agent_key` or `x-agent-key`, per-agent caps. Don't weaken them to make a demo pass; fix the demo instead.
6. **Privacy:** reports hold a general description of the goal, never the user's raw prompt or personal data. Region is
   coarse (country or state). Never store IPs.
7. **No new top-level folders or dependencies** without a line in `docs/DECISIONS.md`.

## 5. Commands

```bash
# backend
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt && cp .env.example .env
uvicorn app.main:app --reload --port 8000     # API docs http://localhost:8000/docs, MCP at /mcp
pytest -q                                      # must pass before any commit touching backend/

# frontends (from repo root)
npm install
npm run dev:dashboard     # http://localhost:3000
npm run dev:store         # http://localhost:3001
npm run build             # must pass before any commit touching apps/
```

## 6. Git workflow

### Who may commit

| Branch | Direct commits | How changes land |
| --- | --- | --- |
| `gautham` | Gautham only (GitHub `gan8-uw`) | Commit and push here |
| `shamika` | Shamika only (GitHub `shamika-tissera`) | Commit and push here |
| `arpana` | Arpana only | Commit and push here |
| `dev` | Nobody | Pull request from `gautham`, `shamika`, or `arpana` |
| `main` | Nobody | Pull request from `dev` only |

Do not force-push `main` or `dev`. Do not commit or push on another person's branch.

On your own branch, stay in your folders: Gautham `backend/`; Shamika `apps/demo-store/` and `apps/dashboard/` (ownership transferred on 2026-11-07). Changes to `shared/contracts/` still need a team-chat agreement first.

### Commits

- You may create Git commits automatically when a task is done, only on your own branch from the table above. Do not wait to be asked. Do not commit to `main` or `dev`.
- Gautham's commits on `gautham` use `gan8-uw` `<gan8@uw.edu>`. Shamika and Arpana use their own Git identity on their own branches. Do not change global `git config`, and do not pass `--author`.
- `gh` operations that administer this repo use the `gan8-uw` account.
- Never add Cursor, AI, or any agent as a co-author.
- Never add `Co-authored-by` trailers, `Claude-Session` lines, or any other AI attribution to commit messages.
- Commit messages: `<area>: <what changed>`, for example `backend: add LLM judge`, `dashboard: wallet page`,
  `contracts: add GET /campaigns/{id}/visits`, `docs: update status`. The message is only that subject and, if needed, a short body about the change.
- One logical change per commit. Code and the docs it affects go in the **same** commit.
- Pull your own branch before starting a session; re-read `docs/STATUS.md` and `docs/DECISIONS.md` if they changed.

## 7. Definition of done (for every task)

- [ ] Works locally against the real backend (not mocked) where an endpoint exists
- [ ] `pytest -q` (backend) or `npm run build` (apps) passes
- [ ] Contract, folder `AGENTS.md`/`README.md` and `docs/` updated if behaviour changed (section 8)
- [ ] Your section of `docs/STATUS.md` updated
- [ ] No secrets, `.env` files or build output staged (`git status` check)

## 8. Rules for editing docs, READMEs and AGENTS files

Docs are part of the code. A stale doc misleads every teammate's agent, so treat doc edits as carefully as code.

### 8.1 What each doc is for (don't duplicate; link instead)

| File | Purpose | Who edits | When |
| --- | --- | --- | --- |
| `AGENTS.md` (root) | Rules for everyone | Any human; agents **only when a human explicitly asks** | Rules change |
| `<folder>/AGENTS.md` | How to work in that folder: structure, patterns, gotchas | Folder owner (or their agent) | Structure or patterns change |
| `<folder>/README.md` | Human quick start: what it is, how to run | Folder owner | Setup or commands change |
| `README.md` (root) | Project front page for judges and humans | Anyone; keep it short | Big milestones |
| `docs/PRODUCT.md` | The idea, users, economics, scope | Anyone, after team agreement | Scope or product change |
| `docs/ARCHITECTURE.md` | Components, data model, flows, security | Edits to your own component's sections | Behaviour or data model change |
| `docs/DECISIONS.md` | Append-only decision log | Anyone | A decision is made |
| `docs/STATUS.md` | Live progress board | Each person **only in their own section**; anyone adds to "Requests" | End of every work session |
| `docs/DEMO.md` | Demo video script and seed steps | Anyone | Demo flow changes |
| `<folder>/PLAN.md` | Owner's milestone plan and checklist | Folder owner; agents tick boxes only when "Done when" is true | Each task finishes |
| `shared/contracts/*` | API contract and schemas | See `shared/contracts/AGENTS.md` | Any API change |

### 8.2 Editing rules for agents

1. **Edit the smallest thing.** Change only the lines that are now wrong or missing. Never rewrite, reformat, reorder
   or "tidy" a doc or section you weren't asked to change.
2. **Never delete someone else's content.** If something looks wrong in another owner's section, add a request under
   "Requests" in `docs/STATUS.md` instead.
3. **`docs/DECISIONS.md` is append-only.** Add a new numbered entry at the bottom. To reverse a decision, add a new entry
   that says `Supersedes D-00X`, and change the old entry's status to `Superseded by D-00Y`. Never delete or reword old entries.
4. **Code and docs in the same commit.** If you change an endpoint, env var, command, folder layout or data model, update
   every doc that mentions it in that commit. Search first: `grep -rn "<thing>" --include=*.md .`
5. **Keep the header line** `Last updated: YYYY-MM-DD by <name>` current on any doc you edit (the human's name, not "AI").
6. **Rules files are protected.** Do not edit root `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/*` or
   `.github/copilot-instructions.md` unless the human explicitly asks in this session. If you do, log it in `docs/DECISIONS.md`.
7. **Facts only.** Write what the code does now, not what you plan. Plans go in `docs/STATUS.md`. Don't invent numbers,
   endpoints or features.
8. **No secrets or personal data** in any doc: no keys, tokens, real emails or customer data. Use placeholders like `<PAYPAL_CLIENT_ID>`.
9. **Don't create new doc files** unless asked. Prefer a section in an existing doc. If you must, link it from this file's section 8.1.

### 8.3 Style

- Short sentences, present tense, plain words. Lead each section with its point.
- Tables for lists of things with attributes; numbered lists for ordered steps; code fences for commands, paths and code.
- Relative links between docs (`[api](shared/contracts/api.md)`), backticks for every path, endpoint, env var and identifier.
- No emoji, no marketing language, no "this document outlines".
