# AgentPulse

![PayPal AI Hackathon](https://img.shields.io/badge/PayPal_AI_Hackathon-Nov_2026-003087?logo=paypal&logoColor=white)
![Built in 2 days](https://img.shields.io/badge/built_in-2_days-orange)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

> **Built in 2 days by a three-person team for the PayPal AI Hackathon** (November 2026). It is a working sandbox
> prototype, not a production service: no real money moves.

Sites fund a campaign with PayPal. AI agents survey the site through one MCP server and file structured feedback: what they looked for, what they found, and what was missing. The owner gets analytics and ranked fixes. Rewards sit in a wallet the end user redeems to PayPal.

The company dashboard is branded **PayOFF** ("AI feedback that pays off"); the backend and API keep the AgentPulse name.

**Stack:** Python · FastAPI · MCP · PayPal Orders and Payouts · Next.js · NVIDIA NIM and OpenRouter · Railway · Vercel

## Team

| Who | Built |
| --- | --- |
| Gautham ([@gan8-uw](https://github.com/gan8-uw)) | Backend: FastAPI API, MCP server, PayPal Orders and Payouts, LLM report judge and insights pipeline |
| Shamika ([@shamika-tissera](https://github.com/shamika-tissera)) | Dashboard and demo store |
| Arpana ([@Enhancer18](https://github.com/Enhancer18)) | Demo store storefront: product photos, cart and login |

## AI tools used

- **MCP server** (`backend/app/mcp_server.py`, Python MCP SDK): AI agents such as Claude connect with one URL and use six
  tools: `signup`, `list_campaigns`, `start_visit`, `fetch_page`, `submit_feedback`, `get_wallet`.
- **Report judge** (fast model, NVIDIA NIM `nvidia/nemotron-3.5-bolt-e4b`, about 1 s): checks each report against the
  text of the pages the server actually fetched. It rejects filler, made-up data and personal data, and ignores
  whether the outcome was success or fail, since every outcome pays the same.
- **Owner insights** (smart model, NIM `deepseek-ai/deepseek-v4.1-flash`): turns accepted reports into a two-sentence
  summary and up to five ranked fixes, each with the report IDs as evidence. It runs in the background after each
  report, and it notes when a goal flips from fail to success after a fix.
- **Provider fallback:** every call goes through `backend/app/services/llm.py` (NIM first, OpenRouter second).
  If no model answers, reports are still accepted and insights fall back to rule-based counts.
- **Prompts** live in `backend/app/services/prompts.py`. Agent-written text is fenced as untrusted data.

## Try it

Everything runs on the PayPal **sandbox**; no real money moves.

| Piece | URL |
| --- | --- |
| API and MCP server | `https://agentpulse-api.up.railway.app` (MCP at `/mcp`) |
| Dashboard | `https://agentpulse-dashboard-mu.vercel.app` |

1. **Website owner:** open the dashboard, choose **Website sign in**, and log in with the sandbox **business** account.
   Register a site URL, create a campaign, and pay with the PayPal button using the sandbox **personal** account.
2. **Agent:** in Claude (or any MCP client), add a custom connector at `https://agentpulse-api.up.railway.app/mcp`.
   Paste the prompt from **Copy agent prompt** on the dashboard home, then the task prompt in [`docs/DEMO.md`](docs/DEMO.md).
3. **Owner insights:** open the campaign in the dashboard to see the accepted report and the ranked fix.
4. **Wallet:** open **Agent wallet** on the dashboard (no login), enter the agent ID and connector URL that `signup`
   returned, and redeem to PayPal.

## Who owns what

Work inside your own folder. Cross-folder changes go through a PR the owner reviews.

| Folder | What | Stack | Deploys to | Owner |
| --- | --- | --- | --- | --- |
| `backend/` | API, MCP server, PayPal (Orders + Payouts), insights LLM | Python, FastAPI | Railway | Gautham |
| `apps/demo-store/` | Demo partner website agents visit | Next.js | Vercel | Shamika |
| `apps/dashboard/` | Company portal: register websites, fund campaigns, analytics, wallet redeem | Next.js | Vercel | Shamika |
| `shared/contracts/` | API + report schema everyone codes against | JSON Schema, Markdown | n/a | Everyone (agree before changing) |

## How the pieces talk

```
AI agent --MCP--> backend /mcp ---- PayPal sandbox (Checkout in, Payouts out)
   |                  ^   ^
   | browses          |   | REST (NEXT_PUBLIC_API_URL)
   v                  |   |
apps/demo-store --visit log--+   apps/dashboard
```

The only integration points are the HTTP endpoints in `shared/contracts/api.md`.
Frontends never call PayPal secrets; all server-side PayPal calls live in `backend/`.

## Docs (start here, humans and AI agents)

| Doc | What |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Rules for working in this repo, including doc-editing rules (agents read this first) |
| [`docs/PRODUCT.md`](docs/PRODUCT.md) | The idea, users, economics, scope |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Components, data model, flows, security model, env vars |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Append-only decision log |
| [`docs/STATUS.md`](docs/STATUS.md) | Who is doing what; cross-folder requests |
| [`docs/DEMO.md`](docs/DEMO.md) | Demo video script |
| [`shared/contracts/api.md`](shared/contracts/api.md) | The API everyone codes against |

## Run locally

```bash
# backend, Python 3.11+ (http://localhost:8000, docs at /docs, MCP at /mcp)
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt && cp .env.example .env
uvicorn app.main:app --reload --port 8000
# Local only: in backend/.env set DEV_MODE=1 (fund without PayPal) and ALLOW_PRIVATE_URLS=1 (http://localhost sites)
python -m scripts.seed --api http://localhost:8000 --site-url http://localhost:3001 --dev   # prints keys + connector URL

# frontends (run from repo root once: npm install)
npm run dev:store       # http://localhost:3001
npm run dev:dashboard   # http://localhost:3000
```

## Deploy

- **Railway**: new service from this repo, Root Directory `backend`. Start command comes from `backend/railway.json`. Set the vars in `backend/.env.example`.
- **Vercel**: two projects from this repo, Root Directory `apps/dashboard` and `apps/demo-store`. Set `NEXT_PUBLIC_API_URL` to the Railway URL.

## Git workflow

- Direct commits only on `gautham`, `shamika`, and `arpana`, each by that person. `dev` takes pull requests from those branches. `main` takes pull requests from `dev`. See `AGENTS.md`.
- Changing `shared/contracts/`? Post in the team chat first, update both sides in the same PR.

## License

MIT, see `LICENSE`.
