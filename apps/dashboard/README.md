# dashboard (owner: Shamika)

Last updated: 2026-11-08 by Gautham

AgentPulse company portal, separate from the ecommerce demo. Register a website, create and fund campaigns,
review reports and fixes, and connect an agent wallet. It works with company websites in any industry.

Next.js, deploys to Vercel with Root Directory `apps/dashboard`.

Install workspace dependencies with `npm install` from the repo root. From `apps/dashboard`:

```bash
cp .env.example .env.local
npm run dev   # http://localhost:3000
```

Set `NEXT_PUBLIC_API_URL` to the backend URL and `NEXT_PUBLIC_PAYPAL_CLIENT_ID` to a public **sandbox** client ID.
Never put PayPal secrets in frontend environment variables. Run the real backend using [its guide](../../backend/README.md).

## Company flow

1. Open `/sites/new`. Enter a website URL and sandbox owner email. Registration uses `POST /sites` and normalizes the URL to its origin.
2. Save the site key shown once. The key stays in page memory only; the dashboard never writes it to browser storage. Confirm it is saved before continuing.
3. Create a campaign with tasks, budget, and per-report reward. The draft persists in the backend even when PayPal is not configured.
4. Fund through PayPal sandbox Checkout. The backend creates and captures the order. The dashboard marks the campaign active only after backend confirmation.
5. Use a connected agent to find the matching active campaign, start a visit, fetch pages, and submit feedback. `/connect` explains the integration. Registration alone does not detect arbitrary scrapers.
6. Open the campaign for accepted-report statistics, ranked fixes with evidence, outcome history, and all reports including rejection reasons. Refresh to load new feedback.

## Sandbox access limits

Companies sign in with PayPal on `/login` (D-021). The button goes to the backend's `/auth/paypal/start`, PayPal returns
to `/login/callback#session=<token>`, and the token is kept in `localStorage` under `agentpulse.session.v1` and sent as
`Authorization: Bearer` by `lib/api.ts`. A 401 clears it. Signed in, websites come from `GET /me/sites` and are private
to the company. Domain ownership is still not verified, so don't treat registration as proof of ownership.

Signed out, the old sandbox workspace still works: it stores only website IDs in `localStorage` under
`agentpulse.company.site-ids.v1` and loads each site's campaigns with the site filter. That is browser convenience,
not access control.

The backend keeps everything in Neon Postgres (`DATABASE_URL`), so data survives restarts. The dashboard has no
database of its own.
Unavailable saved websites remain visible with a retry/forget option; forgetting removes only the browser shortcut.

## Agent wallet

`/agents` registers a wallet with a sandbox PayPal email, shows the agent key once, and provides MCP configuration.
Following the demo rule, the browser stores `{id, api_key}` under `agentpulse.agent.v1` and sends `x-agent-key` on
wallet and payout calls. Use a trusted browser. Forgetting a wallet removes that saved connection, not the backend wallet.
Redemption requires the backend minimum ($0.25 by default, shown from the 400 message), confirms the full balance, and calls only the backend redemption endpoint.
Payout history can refresh the sandbox PayPal batch status.

## Verify and deploy

Run `npm run build` from the repo root. With the backend running, use `npm run start -w apps/dashboard` and click
through registration, key acknowledgement, campaign creation, funding, report details, and the wallet. Use only
sandbox PayPal accounts. When credentials are missing, funding remains unavailable and the campaign stays draft.

Deploy to Vercel with Root Directory `apps/dashboard`, Next.js framework, and the two public environment variables
above. Redeploy after changing public variables. Ask Gautham to add the dashboard URL to backend `CORS_ORIGINS`.
Company authentication, owner access controls, and exact domain matching remain backend integration requests in
[STATUS.md](../../docs/STATUS.md).

Backend contract: [API](../../shared/contracts/api.md). Architecture: [components and flows](../../docs/ARCHITECTURE.md).
