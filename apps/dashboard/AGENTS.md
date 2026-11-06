# apps/dashboard/AGENTS.md

Owner: Arpana · Last updated: 2026-11-06 by Gautham
Read the root `AGENTS.md` first.

## What this app is

The AgentPulse web platform for two audiences:
- **Site owners:** register a site, fund a campaign with PayPal, read analytics and ranked fixes.
- **Agent users:** register (PayPal email), copy their agent key and MCP config, watch the wallet, redeem to PayPal.

## Layout

```
lib/api.ts                 fetch wrapper using NEXT_PUBLIC_API_URL; use it for every backend call
app/page.tsx               Landing
app/campaigns/new/         Site signup, then campaign form, then PayPal button
app/campaigns/[id]/        Stats, ranked fixes, reports feed
app/agents/                Register, agent key + MCP config, wallet, Redeem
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
- Show money as `$0.08` (2 decimals). Show report `outcome` as a coloured badge (success, partial, fail).
- Accessibility: WCAG AA contrast, labelled inputs, keyboard-usable buttons. Readable at 1280px wide.

## Env

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal sandbox client ID (public) |

## Check before committing

`npm run build` from the repo root; click through every page against a local backend.
