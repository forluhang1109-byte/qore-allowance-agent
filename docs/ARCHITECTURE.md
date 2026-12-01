# ARCHITECTURE.md

## The idea in one paragraph

A team lead gives one member a weekly allowance. An agent pays the member's
approved recurring items. The agent is deliberately weak: it holds no money,
it checks no limits, and it cannot invent a payee. All the power lives on
chain, in two places — an **authenticator** that caps what the agent's key
may spend from the owner's account, and a **vault** that holds the reserve
and only opens for the guardian's post-quantum signature.

## Components

```
owner account (hybrid secp256k1 + ML-DSA-87, holds the money)
  │
  ├─ authenticator link ── agent ed25519 key
  │     permission: send (only)
  │     rule "allowance": 1 QOR per payment, 3 QOR per day, uqor only,
  │     expires after 24 h. Enforced by the chain, not by the agent.
  │
  ├─ gas wallet (hybrid) ── submits the agent's requests, pays fees
  │
  └─ AllowanceVault (EVM, 0xa63fAccD00B803fE6CF7d54E4ebfB9ED634f715f) ── the reserve
        guardian = owner
        categories: hosting (1 / 3 QOR), tools (0.5 / 1 QOR), food (blocked)
        withdraw / setCategory: ML-DSA-87 signature, verified on chain by
        the pqcVerify precompile (0x0a01) against the key the chain holds
        for the guardian (pqcKeyStatus, 0x0a02). Nonces stop replays.
```

## Data flow

1. **Setup (once).** Owner and gas wallet register their ML-DSA-87 keys
   (the one transaction the chain accepts classically). Owner links the
   agent key with the spending rule. Owner deploys the vault with a deposit
   and sets the category caps with PQ-signed rule changes.
2. **Daily run.** `node agent.mjs run` reads `allowance.json` and pays each
   item through the agent key. The chain allows or refuses each payment:
   3 paid, 2 refused in the demo (one over the per-payment cap, one over
   the daily cap). The agent prints the chain's verdict and the explorer
   link for every payment.
3. **Top-up.** When the owner's hot balance runs low, the owner withdraws
   from the vault with a PQ-signed transaction (`pnpm vault withdraw`).
   The vault's per-category caps apply on top of the agent's caps.
4. **Drill.** `node drill.mjs` plays the attacker with the classical keys:
   over-cap payment, forged vault withdrawal, forged rule change, payment
   after revoke. All four must be refused; the drill exits non-zero if any
   succeeds.
5. **Verify.** `node check.mjs <tx hash|address>` reads the chain: hybrid
   verification events for native transactions, PQC key and window status
   for accounts, vault state for the contract. `apps/qore-allowance-web`
   shows the same vault state in a browser. Every day, the GitHub Actions
   daily check (`agent/daily-check.mjs`) re-reads the live vault, verifies
   it against the recorded run, simulates the allowance against the live
   state, and runs the local Q-Day drill — read-only, no keys — and appends
   the result to `docs/DAILY_CHECK.md`.

## Why two spending paths?

- The **authenticator** path is the agent's lane: fast, native, and the
  limits travel with the agent key. It is what Workshop 2 teaches.
- The **vault** path is the savings lane: it adds per-category caps and
  PQ-signed rule changes, so the reserve has a second, independent lock
  that a stolen classical key cannot pick. The vault is also where the
  "stolen key gets nothing" claim is demonstrated most directly, because
  its protection is a contract check, not a key permission.

## What the agent never does

- It never sees the owner's ML-DSA-87 key or mnemonic.
- It never decides a payee or an amount: `allowance.json` is the owner's
  list, and the chain enforces the caps.
- It never calls an LLM. See `AI_USAGE.md`.

## Dependencies

- `@qorechain/sdk` 0.14.0 (pinned in `agent/`, `^0.14.0` in `contracts/`),
  `@qorechain/evm` 0.14.0, `@cosmjs/stargate` 0.39, `viem` 2, Foundry 1.10.
- Testnet: `qorechain-diana`, EVM chain id 9800,
  REST `https://api-testnet.qore.host`, RPC `https://rpc-testnet.qore.host`,
  EVM RPC `https://evm-testnet.qore.host`, explorer
  `https://explore.qore.network`.
