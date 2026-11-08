# demo-store (owner: Shamika)

Last updated: 2026-11-06 by Shamika

The partner website agents visit. Product pages, shipping info, and an intentionally missing returns policy (the planted gap the demo fixes). `middleware.ts` forwards agent visits to the backend.

The eight-product Summit Gear catalog uses server-rendered text, local vector illustrations, and schema.org `Product` JSON-LD. It has no cart or checkout. Prices are demo catalog prices in USD.

## Run locally

Install dependencies with `npm install` from the repo root. From `apps/demo-store`:

```bash
cp .env.example .env.local
npm run dev   # http://localhost:3001
```

Set `NEXT_PUBLIC_API_URL` to the backend base URL without a trailing slash. Register the store with `POST /sites` through the dashboard or backend setup, then save the returned `api_key` as `AGENTPULSE_SITE_KEY` in `.env.local`. Never commit that file. The store calls only `POST /visits/log`, from middleware; site registration is an operator setup step.

Requests carrying `x-agentpulse-visit` are logged with the server-only site key, path, user agent, and optional country from `x-vercel-ip-country`. No IP is forwarded. Requests without the visit header do not create logs. The backend must be running and the token must come from `start_visit` to record a valid visit.

## Demo fix

Leave `DEMO_FIXED` unset or set it to `0` for the planted gap. `/returns` responds with 404, and policy links and content are absent from HTML and JSON-LD. Set `DEMO_FIXED=1` and restart the local server to enable the policy and its navigation links. Any other value keeps the gap. Pages render on each request, so the flag is not frozen into static HTML. On Vercel, change the environment variable and redeploy.

## Verify

From the repo root:

```bash
npm run build
npm run start -w apps/demo-store
# In another terminal, with DEMO_FIXED unset or 0:
node apps/demo-store/scripts/check-store.mjs http://localhost:3001
# Restart the store with DEMO_FIXED=1, then:
node apps/demo-store/scripts/check-store.mjs http://localhost:3001 --fixed
curl -H 'x-agentpulse-visit: test' http://localhost:3001/
```

The script checks all product pages, structured prices, specifications, shipping, missing routes, and the policy gate. The curl request must produce `POST /visits/log` in the backend access log; 404 for this unknown token is expected. A valid token and matching site key are required to verify an accepted report. Use [the backend setup](../../backend/README.md) for the real API and MCP server.

## Deploy to Vercel

1. Import this repository into the intended Vercel account. Set Root Directory to `apps/demo-store`, framework to Next.js, and use the detected workspace install with build command `npm run build` in that root.
2. Set `NEXT_PUBLIC_API_URL` to the deployed Railway API URL. Leave `DEMO_FIXED=0` for the first demo run. Deploy and note the stable store URL.
3. Register that stable URL with `POST /sites` using the owner identity through the dashboard or backend setup. Store the returned key privately as `AGENTPULSE_SITE_KEY` in Vercel for each environment being tested, then redeploy. Do not put the key in build commands or `NEXT_PUBLIC_` variables.
4. Run the verification script against the deployed URL, then use a real MCP `start_visit` and `fetch_page`. The store must be publicly reachable by the backend; Vercel deployment protection must allow the agent to fetch it.
5. Share the stable URL and site ID with Gautham for integration. Backend storage is in memory: after a backend restart, re-register/re-seed and update the site key before testing again.

Backend contract: [API](../../shared/contracts/api.md). Demo sequence: [demo script](../../docs/DEMO.md).
