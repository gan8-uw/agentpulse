# apps/dashboard/AGENTS.md

Owner: Shamika · Last updated: 2026-11-08 by Gautham
Read the root `AGENTS.md` first.

## What this app is

The AgentPulse web platform for two audiences:
- **Site owners:** register a site, fund a campaign with PayPal, read analytics and ranked fixes.
- **Agent users:** register (PayPal email), copy their agent key and MCP config, watch the wallet, redeem to PayPal.

## Layout

```
lib/api.ts                 fetch wrapper using NEXT_PUBLIC_API_URL; use it for every backend call
lib/types.ts               Types for the existing backend contract
app/components/            Shell, browser workspace, shared UI, PayPal Checkout
app/globals.css            Responsive company dashboard styles
app/page.tsx               Overview for websites remembered in this browser
app/sites/                 Website list, registration, and per-site campaigns
app/campaigns/             Campaign list
app/campaigns/new/         Campaign form, then PayPal button
app/campaigns/[id]/        Stats, ranked fixes, goal history, reports feed
app/agents/                Register, agent key + MCP config, wallet, Redeem
app/connect/               MCP and signed-log integration guide
app/login/                 Log in with PayPal (login-panel.tsx) and callback/ (stores the session from the URL fragment)
lib/session.ts             Session token in localStorage; lib/api.ts sends it as Authorization: Bearer
```

## Rules

- Call only endpoints in `shared/contracts/api.md`, through `lib/api.ts`. Missing endpoint: add a request in
  `docs/STATUS.md`, don't fake it.
- **PayPal button:** `@paypal/react-paypal-js` with `NEXT_PUBLIC_PAYPAL_CLIENT_ID` (sandbox, public).
  `createOrder` calls `POST /campaigns/{id}/paypal/order` and returns `order_id`; `onApprove` calls
  `POST /campaigns/{id}/paypal/capture` with `{order_id}`. Never handle PayPal secrets or capture on the client.
- **Keys:** the site `api_key` from `POST /sites` and the agent `api_key` from `POST /agents` are shown once, with a copy
  button and a warning. For the demo, keep the agent key in `localStorage` and send it as `x-agent-key` on wallet and redeem calls.
- MCP config snippet to show: `{ "mcpServers": { "agentpulse": { "url": "<API_URL>/mcp" } } }`, plus the agent key.
  The agent page also copies the Claude connector URL `<API_URL>/mcp/?key=<agent key>`; it shows the key masked.
- Insights: while `GET /campaigns/{id}/insights` returns `refreshing: true`, the campaign page polls it every 5 seconds.
- Redeem: the page does not hardcode the minimum. The backend returns 400 with the minimum, and the page shows that message.
  PayPal 402/502 errors show `paypal.debug_id` after the detail.
- Show money as `$0.08` (2 decimals). Show report `outcome` as a coloured badge (success, partial, fail).
- Accessibility: WCAG AA contrast, labelled inputs, keyboard-usable buttons. Readable at 1280px wide.
- Company sign-in is Log in with PayPal through the backend (D-021); never simulate a successful login in the UI. Domain verification has no contract yet.
- Signed in, `useWorkspace()` lists sites from `GET /me/sites` and `company` is set. Signed out, the browser workspace stores only site IDs. Keep site keys in registration page memory only. Fetch campaigns with `site_id`; do not enumerate all companies through the unfiltered listing.
- Registration normalizes website URLs to an HTTP(S) origin and rejects embedded credentials. Backend validation and exact domain matching remain Gautham's responsibility.
- Keep loading, unavailable-backend, missing-site, empty-report, and missing-PayPal-configuration states usable. Do not fabricate report counts or insights.

## Env

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal sandbox client ID (public) |

## Check before committing

`npm run build` from the repo root; click through every page against a local backend.
