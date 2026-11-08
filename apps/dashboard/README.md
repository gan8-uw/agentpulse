# dashboard (owner: Shamika)

Last updated: 2026-11-07 by Shamika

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

Company authentication and domain verification are not implemented in the backend contract. `/login` explains that
PayPal company sign-in is unavailable. PayPal Checkout is funding, not authentication. Do not use this prototype
for private company information or treat website registration as proof of domain ownership.

The workspace stores only website IDs in `localStorage` under `agentpulse.company.site-ids.v1`. It requests each
known site's campaigns using the contract's site filter and does not use the global campaign listing. This is
browser convenience, not access control. On another browser, use the website ID form on `/sites` to reopen a site.
If browser storage is unavailable, the page warns that IDs must be saved separately.

The backend uses in-memory storage. A backend restart removes registrations, campaigns, reports, and wallets.
Unavailable saved websites remain visible with a retry/forget option; forgetting removes only the browser shortcut.

## Agent wallet

`/agents` registers a wallet with a sandbox PayPal email, shows the agent key once, and provides MCP configuration.
Following the demo rule, the browser stores `{id, api_key}` under `agentpulse.agent.v1` and sends `x-agent-key` on
wallet and payout calls. Use a trusted browser. Forgetting a wallet removes that saved connection, not the backend wallet.
Redemption requires at least $0.50, confirms the full balance, and calls only the backend redemption endpoint.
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
