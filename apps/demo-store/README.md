# demo-store (owner: Shamika)

The partner website agents visit. Product pages, shipping info, and an intentionally missing returns policy (the planted gap the demo fixes). `middleware.ts` forwards agent visits to the backend.

Next.js, deploys to Vercel with Root Directory `apps/demo-store`.

```bash
cp .env.example .env.local
npm run dev   # http://localhost:3001
```

Backend contract: `shared/contracts/api.md`.
