# AI_USAGE.md — what AI did and did not do in this build

This file is an honest record for the "Best AI-Native Build" award and for
anyone reviewing the work.

## What AI did

- **Research**: read the QoreChain docs (Workshop 2 guide, precompile
  addresses, faucet rules) and the fest Rules/Prizes pages, and summarised
  the Advanced A track requirements.
- **Design**: proposed the allowance scenario (vault + capped agent + drill)
  and the contract shape (per-category caps, PQ-signed rule changes).
- **Code**: wrote `AllowanceVault.sol`, its Foundry tests, the `window.ts` /
  `vault.ts` CLIs, `agent.mjs`, `drill.mjs`, `check.mjs`, the shared pure
  logic in `agent/lib.mjs` (amount parsing, cap decisions, vault
  simulation), the read-only daily check (`agent/daily-check.mjs`), the
  CI and daily-check GitHub Actions workflows, and the vault panel in
  `apps/qore-allowance-web/`, following the patterns in the official
  Workshop 2 guide and the `@qorechain/sdk` API.
- **Review**: ran `forge test` (45 tests), `tsc --noEmit`, `node --check`,
  `npm run build` for the web app, the daily check against the live vault
  (first entry: PASS), and read-only checks against the live testnet
  REST/RPC endpoints.

## What AI did NOT do

- **No runtime LLM in the agent.** The agent pays the allowance list
  (`agent/allowance.json`) and lets the chain enforce the caps. It does not
  call any model, does not decide payees by itself, and does not hold any
  credentials beyond the throwaway testnet keys it creates locally.
- **No autonomous spending.** Every QOR movement is either inside the
  on-chain caps the owner wrote, or signed by the owner's ML-DSA-87 key.
  The agent cannot invent a payee or raise a limit.
- **No registration or submission.** The fest registration (GitHub + X +
  QoreX testnet address) and the GitHub repo creation were done by a human
  operator, not by the agent. See `SUBMISSION.md`.
- **No copying of the workshop code.** The official Workshop 2 example was
  used as a reference (its guide and its public SDK usage patterns). All
  files in this repository were written for this project; the vault contract,
  the agent, the drill and the docs are original. The upstream example is
  not included in this repository.

## Human decisions in this build

- The allowance scenario and the category set (hosting / tools / food).
- The caps (1 QOR per payment, 3 QOR per day, 24-hour agent expiry).
- The decision to submit to Advanced A and to keep the build testnet-only.
