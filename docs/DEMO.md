# Demo script (video under 3 minutes)

Last updated: 2026-11-08 by Gautham

## Before recording

1. Backend on Railway with PayPal sandbox and LLM keys (OpenRouter and/or NVIDIA NIM) set; store and dashboard on Vercel.
2. Run the seed (see `backend/AGENTS.md`), or create the site and agent by hand in the dashboard.
3. Store deployed with `DEMO_FIXED` unset or `0` (returns policy missing). Register its stable URL and set the matching `AGENTPULSE_SITE_KEY`; see [store setup](../apps/demo-store/README.md). After a backend restart, re-seed and update that key.
4. A PayPal sandbox **business** account (receives campaign funds) and **personal** account (agent wallet owner) ready.
5. In Claude, add a custom connector at `<API_URL>/mcp` (no key). Ask it to call `signup` with the end user's name and PayPal email, then reconnect using the `mcp_url` it returns. Or use the seed script's `claude_connector_url`. Save that URL: a second signup with the same email does not return the key again.
6. Backup if the PayPal button misbehaves on camera: the deploy keeps `DEV_MODE=1`, so `POST /dev/fund/{id}` funds a campaign instantly.

## Agent prompt (type this in Claude)

> Use the AgentPulse tools. List the funded campaigns for the Summit Gear store and start a visit. Read the store
> with fetch_page only: the home page, one product page, and any shipping or returns page you can find. My task:
> find Summit Gear's returns policy (how many days, and who pays return shipping). Then submit_feedback with a
> general description of the goal, every page you read in pages_visited, what you found in data_extracted, anything
> missing in missing_or_unclear, and an honest outcome. Finally show my wallet balance.

For the re-run after `DEMO_FIXED=1`, send the same prompt again in a new chat; it starts a new visit.

## Shots

| Time | Shot | What to say |
| --- | --- | --- |
| 0:00 | Title + problem | Agents are invisible to the sites they read; payments only flow one way |
| 0:20 | Dashboard: register store, fund $10 with the PayPal button | Sites pay for feedback; 20% fee, $8 pool |
| 0:50 | Agent in Claude: "find the returns policy on this store" using AgentPulse tools | One MCP install; visits are logged server-side |
| 1:20 | Report accepted, wallet +$0.08 | Rewards build up in a wallet the user owns |
| 1:40 | Dashboard insights: "No returns policy" ranked #1 | LLM turns reports into ranked fixes |
| 2:00 | Set `DEMO_FIXED=1` and redeploy the store (restart locally); agent starts a new visit and re-runs, outcome fail to success | Feedback that changes the site |
| 2:20 | Dashboard `/agents` (no company login): open the wallet with the agent ID and connector URL, redeem to PayPal; show payout batch ID | PayPal Payouts closes the loop |
| 2:40 | Architecture slide + trust checks | Proof of visit, sybil caps, same pay for every outcome |
