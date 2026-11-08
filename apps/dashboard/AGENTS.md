# apps/dashboard/AGENTS.md

Owner: Shamika · Last updated: 2026-11-08 by Gautham
Read the root `AGENTS.md` first.

## What this app is

The PayOFF web platform for two audiences:
- **Site owners:** register a site, fund a campaign with PayPal, read analytics and ranked fixes.
- **Agent users:** open `/` and copy the agent prompt. No dashboard account and no wallet page. The agent calls `signup` itself, and PayPal pays the email from that call. `/agents` and `/connect` redirect home; the old screens stay in those files, unused.

## Layout

```
lib/api.ts                 fetch wrapper using NEXT_PUBLIC_API_URL; use it for every backend call
lib/types.ts               Types for the existing backend contract
app/components/            Shell, browser workspace, shared UI, PayPal Checkout
components/ui/             Tailwind UI. `dev-tool-landing-page.tsx` is the public home
app/globals.css            Light workspace styles in `@layer base`, same white and rose palette as the public landing, plus Tailwind utilities (no preflight)
app/page.tsx               Public landing. Copy button writes the agent setup prompt for the public MCP. "Want to start a campaign? Sign in" goes to `/login`
app/overview/              Company workspace overview (the old home)
app/sites/                 Website list, registration, and per-site campaigns
app/campaigns/             Campaign list
app/campaigns/new/         Campaign form, then PayPal button
app/campaigns/[id]/        Stats, ranked fixes, goal history, reports feed
app/agents/               Redirects home. Wallet screen is unused in the file (payouts stay in the agent)
app/connect/               Redirects home. MCP guide is unused in the file (merchants do not see it)
app/error.tsx             Route error boundary
app/icon.svg              Favicon (pulse mark)
lib/format.ts             `plural()` for counts in copy
app/login/                 Log in with PayPal (login-panel.tsx) and callback/ (stores the session from the URL fragment)
lib/session.ts             Session token in localStorage; lib/api.ts sends it as Authorization: Bearer
```

## Rules

- Call only endpoints in `shared/contracts/api.md`, through `lib/api.ts`. Missing endpoint: add a request in
  `docs/STATUS.md`, don't fake it.
- **PayPal button:** `@paypal/react-paypal-js` with `NEXT_PUBLIC_PAYPAL_CLIENT_ID` (sandbox, public).
  `createOrder` calls `POST /campaigns/{id}/paypal/order` and returns `order_id`; `onApprove` calls
  `POST /campaigns/{id}/paypal/capture` with `{order_id}`. Never handle PayPal secrets or capture on the client.
- **Keys:** `POST /sites` still returns a site `api_key` for signed visit logs. The demo does not show it. Visits are recorded by the agent fetch tool. `/agents` is hidden, so the dashboard does not store an agent key.
- The landing copy button writes a prompt for `https://agentpulse-api.up.railway.app/mcp` (no key, no account). It tells the agent to install that server, call `signup`, reconnect at `mcp_url`, web-search on its own, match results with `list_campaigns`, then `fetch_page` and `submit_feedback`. The server does not scrape the open web.
  `/agents` and `/connect` redirect home and are not linked from the merchant workspace.
- Insights: while `GET /campaigns/{id}/insights` returns `refreshing: true`, the campaign page polls it every 5 seconds.
- Redeem: the page does not hardcode the minimum. The backend returns 400 with the minimum, and the page shows that message.
  PayPal 402/502 errors show `paypal.debug_id` after the detail.
- Show money as `$0.08` (2 decimals). Show report `outcome` as a coloured badge (success, partial, fail).
- Accessibility: WCAG AA contrast, labelled inputs, keyboard-usable buttons. Readable at 1280px wide.
- Company sign-in is Log in with PayPal through the backend (D-021); never simulate a successful login in the UI. The PayPal session is the account. Do not offer a signed-out workspace, an owner-email field, or a way to register a website before sign-in. Domain verification has no contract yet.
- Signed in, `useWorkspace()` lists sites from `GET /me/sites` and `company` is set. Unsigned app routes redirect to `/login`. `/agents` and `/connect` redirect to `/` (`HIDDEN_ROUTES` in `shell.tsx`). After registration the page goes to the new campaign. Fetch campaigns with `site_id`; do not enumerate all companies through the unfiltered listing.
- Registration normalizes website URLs to an HTTP(S) origin and rejects embedded credentials. Backend validation and exact domain matching remain Gautham's responsibility.
- Keep loading, unavailable-backend, missing-site, empty-report, and missing-PayPal-configuration states usable. Do not fabricate report counts or insights.

## Env

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal sandbox client ID (public) |

## Check before committing

`npm run build` from the repo root; click through every page against a local backend.
