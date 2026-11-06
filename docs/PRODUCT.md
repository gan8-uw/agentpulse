# Product: AgentPulse

Last updated: 2026-11-06 by Gautham

Full PRD (team doc): https://claude.ai/artifact/JtNz5AnaRriaZMjxqTwSsJ

## Problem

AI agents are a growing share of web traffic, but site owners can't see them. Analytics tools are built for humans and
search crawlers, so owners don't know what query brought an agent in, what it read, or why it gave up. Payment rails
for agents run one way (agents pay to access content); nothing rewards an agent for telling a site how to improve.

## Solution

A paid AI survey. Sites fund campaigns with PayPal. Agents connected through one MCP server visit the site,
submit structured feedback, and earn a reward into a wallet the end user owns. The owner gets analytics:
what agents looked for, what they extracted, and ranked fixes.

## Users

| Persona | Wants | Gets |
| --- | --- | --- |
| Website owner | To know how AI agents find and read their site | Dashboard: agent queries, extracted data, gaps, ranked fixes |
| Agent developer / operator | Rewards for browsing their agent already does | One MCP install; rewards land in the user's wallet |
| End user (wallet owner) | Good answers, and money for their agent's work | Owns the wallet; redeems to their own PayPal |

## Core loop (what the demo must show)

1. Owner registers the site and funds a $10 campaign (PayPal Checkout, sandbox).
2. End user calls MCP `signup` with their name and PayPal email (no key yet), then reconnects at the returned `mcp_url`. The agent calls `list_campaigns`, then `start_visit`, and browses with `fetch_page` (or with the visit header).
3. Agent calls `submit_feedback`. The server checks it against its own visit log.
4. Accepted report: +$0.08 to the user's wallet. Campaign balance goes down.
5. Owner dashboard shows insights, for example "No returns policy found" ranked #1.
6. Owner applies the fix, the agent re-runs, and the outcome goes from fail to success.
7. User redeems the wallet to PayPal (Payouts, sandbox).

## Economics

- Default reward: $0.08 per accepted report. Same pay for success, partial or fail (no incentive to slant).
- Platform fee: 20% at capture. A $10 campaign leaves an $8.00 pool, or 100 reports.
- Wallet redemption minimum: $0.25 (demo, `MIN_REDEEM_USD`), about $5 in production, to beat per-payout costs.
- Cap: 5 paid reports per wallet per campaign.

## Two modes (pitch framing)

- **Commissioned audits** (built for the hackathon): the site sets tasks and agents run them. No user data involved.
- **Organic reports** (later): agents report on visits their users actually asked for, with wallet-owner opt-in and
  general descriptions of the goal.

## In scope for Nov 12

- Demo store with a planted gap (no returns policy)
- Backend: REST API, MCP server, wallet ledger, PayPal Orders + Payouts, LLM insights + report judge (OpenRouter or NVIDIA NIM)
- Dashboard: site signup, fund campaign, insights, reports feed, agent setup, wallet + redeem
- Hosted on Vercel + Railway, public GitHub repo, MIT license, demo video

## Out of scope

KYC and real-money payouts; snippet for arbitrary third-party sites; reputation scoring; splitting one wallet across
users; precise geolocation; PayPal MCP / agent toolkit (we use REST only).

## Known risks and patches

See the "Holes and patches" section in the PRD and `docs/ARCHITECTURE.md` (Security model).
Open items: LLM report judge, opt-in toggle for sharing query and region, persistence (Neon when `DATABASE_URL` is set),
money-transmitter question for production (answer: move to PayPal's multiparty/marketplace setup).
