# dashboard (owner: Shamika)

Last updated: 2026-11-08 by Gautham

PayOFF company portal, separate from the ecommerce demo. AI feedback that pays off. `/` is a public landing page. The
prompt panel copies instructions to install the public MCP, search the web in the agent, match funded sites, then fetch and submit feedback. The server does not scrape. Website owners use "Website sign in" to open
PayPal login, then register a site, fund campaigns, and review reports. It works with company websites in any industry.

Next.js, deploys to Vercel with Root Directory `apps/dashboard`.

Install workspace dependencies with `npm install` from the repo root. From `apps/dashboard`:

```bash
cp .env.example .env.local
npm run dev   # http://localhost:3000
```

Set `NEXT_PUBLIC_API_URL` to the backend URL and `NEXT_PUBLIC_PAYPAL_CLIENT_ID` to a public **sandbox** client ID.
Never put PayPal secrets in frontend environment variables. Run the real backend using [its guide](../../backend/README.md).

## Company flow

1. Sign in with PayPal on `/login`. That creates the company account. The workspace stays closed until this succeeds.
2. Open `/sites/new`. Enter a website URL. Registration uses `POST /sites` with the PayPal session and normalizes the URL to its origin.
3. Save the site key shown once. The key stays in page memory only; the dashboard never writes it to browser storage. Confirm it is saved before continuing.
4. Create a campaign with tasks, budget, and per-report reward. The draft persists in the backend even when PayPal is not configured.
5. Fund through PayPal sandbox Checkout. The backend creates and captures the order. The dashboard marks the campaign active only after backend confirmation.
6. Use a connected agent to find the matching active campaign, start a visit, fetch pages, and submit feedback. `/connect` explains the integration. Registration alone does not detect arbitrary scrapers.
7. Open the campaign for accepted-report statistics, ranked fixes with evidence, outcome history, and all reports including rejection reasons. Refresh to load new feedback.

## Sandbox access limits

Companies sign in with PayPal on `/login` before anything else (D-021). That sign-in is the account.
The button goes to the backend's `/auth/paypal/start`, PayPal returns to `/login/callback#session=<token>`, and the
token is kept in `localStorage` under `agentpulse.session.v1` and sent as `Authorization: Bearer` by `lib/api.ts`.
A 401 clears it. After sign-in the dashboard opens `/overview`. Websites come from `GET /me/sites` and are private
to the company. Registering a website does not ask for an owner email; the PayPal account is the owner. Domain
ownership is still not verified, so don't treat registration as proof of ownership.

There is no signed-out workspace. `/overview`, `/sites`, `/campaigns`, `/agents` and `/connect` redirect to
`/login` until a PayPal session exists. `/` stays public. Its copy button writes the agent setup prompt for `https://agentpulse-api.up.railway.app/mcp`.

The backend keeps everything in Neon Postgres (`DATABASE_URL`), so data survives restarts. The dashboard has no
database of its own. Hiding a website removes it from the current list only; it stays on the company account.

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
