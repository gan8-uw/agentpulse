# apps/demo-store/AGENTS.md

Owner: Shamika · Last updated: 2026-11-06 by Shamika
Read the root `AGENTS.md` first.

## What this app is

"Summit Gear", a small outdoor store that AI agents visit during campaigns. It must look like a real store
and contain one **planted gap**: there is no returns policy. The demo "fix" adds it.

## Layout

```
middleware.ts            Forwards agent requests (header x-agentpulse-visit) to backend /visits/log, signed
lib/products.ts          Eight products, specifications, and USD price formatting
app/layout.tsx           Dynamic server-rendered shell and flag-gated policy links
app/globals.css          Responsive store styles
app/components/          Local server-rendered product illustrations
app/page.tsx             Product list
app/products/[id]/       Product detail, metadata, and Product JSON-LD
app/shipping/            Shipping info (deliberately no returns info)
app/returns/             Policy; returns 404 unless DEMO_FIXED is exactly 1
app/not-found.tsx        Shared 404 without policy content
scripts/check-store.mjs  Checks rendered pages and both policy states
```

## Rules

- **Never remove or weaken `middleware.ts` logging.** It is the proof of visit. Keep the matcher covering every page.
- `AGENTPULSE_SITE_KEY` is server-only. Never prefix it `NEXT_PUBLIC_`, never use it in client components.
- The returns policy must only appear when `process.env.DEMO_FIXED === "1"` (a `/returns` page plus a nav link).
  Without the flag there must be **no** returns information anywhere, including JSON-LD.
- Keep pages server-rendered HTML with real text. Agents read HTML, so avoid content that only appears after
  client-side JavaScript runs.
- Make content easy to check against reports: clear prices, shipping times, product specs. Add schema.org `Product` JSON-LD.
- No calls to the backend except `/visits/log` in middleware.
- Middleware forwards only the optional coarse country header, never the IP. Keep the site key server-only.
- The root layout uses `force-dynamic` so the policy gate is evaluated at request time. Restart locally or redeploy on Vercel after changing environment variables.
- Keep JSON-LD prices and specifications derived from `lib/products.ts`; escape `<` when serializing JSON-LD.

## Env

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `AGENTPULSE_SITE_KEY` | Secret from `POST /sites`; signs visit logs |
| `DEMO_FIXED` | `1` turns on the returns policy (the fix) |

## Check before committing

`npm run build` from the repo root, then `curl -H "x-agentpulse-visit: test" localhost:3001/` and confirm the backend
receives a log call (404 for an unknown token is expected).
Run `node apps/demo-store/scripts/check-store.mjs http://localhost:3001` from the repo root, then restart with
`DEMO_FIXED=1` and repeat with `--fixed`. See `README.md` for setup and deployment steps.
