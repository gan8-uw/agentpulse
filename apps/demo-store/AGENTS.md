# apps/demo-store/AGENTS.md

Owner: Shamika · Last updated: 2026-11-06 by Gautham
Read the root `AGENTS.md` first.

## What this app is

"Summit Gear", a small outdoor store that AI agents visit during campaigns. It must look like a real store
and contain one **planted gap**: there is no returns policy. The demo "fix" adds it.

## Layout

```
middleware.ts            Forwards agent requests (header x-agentpulse-visit) to backend /visits/log, signed
lib/products.ts          Product data
app/layout.tsx           Shell and nav
app/page.tsx             Product list
app/products/[id]/       Product page
app/shipping/            Shipping info (deliberately no returns info)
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

## Env

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `AGENTPULSE_SITE_KEY` | Secret from `POST /sites`; signs visit logs |
| `DEMO_FIXED` | `1` turns on the returns policy (the fix) |

## Check before committing

`npm run build` from the repo root, then `curl -H "x-agentpulse-visit: test" localhost:3001/` and confirm the backend
receives a log call (404 for an unknown token is expected).
