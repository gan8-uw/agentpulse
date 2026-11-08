# AgentPulse

Last updated: 2026-11-07 by Shamika

Sites fund a campaign with PayPal. AI agents survey the site through one MCP server and file structured feedback: what they looked for, what they found, and what was missing. The owner gets analytics and ranked fixes. Rewards sit in a wallet the end user redeems to PayPal.

PayPal AI Hackathon. Submission deadline: **Thu Nov 12, 2026, 12:00pm PT**.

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
# backend (http://localhost:8000, docs at /docs, MCP at /mcp)
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt && cp .env.example .env
uvicorn app.main:app --reload --port 8000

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
