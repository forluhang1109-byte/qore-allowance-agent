# QoreAllowance — a post-quantum allowance agent

[![CI](https://github.com/forluhang1109-byte/qore-allowance-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/forluhang1109-byte/qore-allowance-agent/actions/workflows/ci.yml)

**Build Before Q-Day · Advanced A: Post-Quantum AI Agents · QoreChain diana testnet**

A team lead funds an allowance for one member. An AI agent pays the member's
approved recurring items (hosting, tools, food) from the lead's account — but
the agent holds no money and checks no limits itself. Every limit lives on
chain:

- **The agent's day-to-day spending** is capped by an on-chain authenticator:
  send-only, 1 QOR per payment, 3 QOR per day, 24-hour expiry. The chain
  refuses anything over the caps, even if the agent is prompt-injected or its
  server is stolen.
- **The reserve** lives in the `AllowanceVault` and moves only with the
  guardian's ML-DSA-87 signature, verified on chain by the `pqcVerify`
  precompile. A stolen secp256k1 key cannot move a single QOR — and it cannot
  loosen the rules either, because changing a category cap also needs a fresh
  post-quantum signature.
- **The Q-Day drill** (`agent/drill.mjs`) proves it: with the classical keys
  in the attacker's hands, four attacks (over-cap payment, forged vault
  withdrawal, forged rule change, payment after revoke) are all refused by
  the chain.

## Layout

| Path | What it is |
|---|---|
| `contracts/` | `AllowanceVault.sol` (Foundry) + `window.ts` / `vault.ts` CLIs |
| `agent/` | The allowance agent (`agent.mjs`), the Q-Day drill (`drill.mjs`), read-only verification (`check.mjs`), `allowance.json` |
| `apps/qore-allowance-web/` | Demo dashboard: live vault state read from the chain (balance, caps, spent today) plus the recorded live run — agent run table, vault attack, Q-Day drill — with explorer links, and the latest daily verification entry |
| `docs/` | Architecture, demo transcript, testnet runbook, chain findings, daily verification log |

## Quickstart (testnet only)

```sh
# 1. Contracts: tests need no account
cd contracts && pnpm install && pnpm forge-std && forge test   # 42 tests pass

# 2. Agent: install, then create throwaway testnet keys
cd ../agent && npm install && npm test   # 10 tests pass (amount parsing, cap rules, live-run reproduction)
node agent.mjs owner-init           # owner account (testnet only)
node agent.mjs init                 # agent key + gas wallet
# Fund both from the dashboard faucet (100 QOR / 24h): dashboard.qorechain.io/faucet

# 3. Register post-quantum keys, link the agent, run the allowance
node agent.mjs register owner
node agent.mjs register gas
node agent.mjs link 1 3             # 1 QOR per payment, 3 QOR per day, 24 h
node agent.mjs run                  # pays allowance.json: 3 paid, 2 refused by the chain

# 4. Vault: deploy, set caps, prove the drill
cd ../contracts
cp .env.example .env                # set QORE_MNEMONIC + PRIVATE_KEY (throwaway testnet only)
pnpm window register && pnpm window:scoped
pnpm deploy:testnet
pnpm vault set-category hosting 1 3 1
pnpm vault set-category tools 0.5 1 1
pnpm vault attack <to> 0.5 hosting  # forged signature -> BLOCKED
cd ../agent && node drill.mjs       # full Q-Day drill

# 5. Verify anything read-only
node check.mjs <tx hash or address>
```

Full step-by-step: [`docs/RUNBOOK.md`](docs/RUNBOOK.md). Demo transcript:
[`docs/DEMO.md`](docs/DEMO.md). Chain findings from the live run:
[`docs/CHAIN_NOTES.md`](docs/CHAIN_NOTES.md).

## Tests

59 tests, all passing, no account needed:

- `contracts/` — **45 Foundry tests**: 12 core (caps, nonces, replay, key
  state) + 33 edge cases (`AllowanceVaultEdge.t.sol`: cap boundaries to one
  wei, zero-amount and over-balance withdrawals, rule replay, empty
  signatures, message binding to chain id and vault address, per-day and
  per-category accounting, event emission, a per-payment cap looser than
  the daily cap (the daily cap binds), 3 fuzz round-trips at 256 runs
  each). Run: `cd contracts && forge test`.
- `agent/` — **14 Node tests** (`allowance.test.mjs`): amount parsing
  (including the decimal case that crashed the first drill run),
  `allowance.json` validation, cap-decision rules, vault-simulation rules
  (blocked category, per-tx and daily caps against live spent-today, unknown
  category), and a reproduction of the recorded live run (3 paid / 2 refused
  through the authenticator, 2 paid / 3 refused through the vault) plus the
  drill's refusal logic. Run: `cd agent && npm test`.

## Continuous checks

- **CI** (`.github/workflows/ci.yml`, runs on every push to `main` and every
  pull request): Foundry tests, agent tests + script syntax check, contract
  scripts typecheck, and the dashboard build. All four jobs must pass.
- **Daily agent check** (`.github/workflows/daily-agent-check.yml`, 02:00 UTC
  daily): read-only verification of the live demo — it reads the deployed
  vault from the public EVM RPC, verifies guardian/caps/nonces against the
  recorded run in [`docs/DEMO.md`](docs/DEMO.md), simulates the allowance
  against the live spent-today numbers (vault caps and authenticator caps),
  and runs the local Q-Day drill (two forged-signature attacks simulated
  against the live vault, two cap-logic simulations). It holds no keys,
  signs nothing and broadcasts nothing. Results append to
  [`docs/DAILY_CHECK.md`](docs/DAILY_CHECK.md), committed back by the
  workflow. Run it locally: `cd agent && node daily-check.mjs`.

## Testnet addresses

| What | Address |
|---|---|
| AllowanceVault | `0xa63fAccD00B803fE6CF7d54E4ebfB9ED634f715f` (deployed 2026-12-01, diana testnet; deploy tx `0x6bbd7b823770fe3d0e2e924aa982797a774f3ed704eb0bd94c3f646871783fa1`) |
| Owner / guardian (demo throwaway) | `qor19juhk2k69twv5x2z9yprzzkzhf968n7h4n3mkv` (`0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`) |
| Registered QoreX address | `qor18p9kzq9n68fg0wemp0608d0gntwxw8kgh3s6ul` |
| Agent gas wallet | `qor1d25vsyjm4zl7ajxcnhg22zp4wjh78zq8l0y955` (`0x6AA8c8125bA8BfEEC8d89dd0A5083574afE38807`) |

## Track requirements, on chain

- **Post-quantum agent identity and signing**: the agent's ML-DSA-87 key is
  registered with proof of possession; owner transactions are hybrid-signed
  (secp256k1 + ML-DSA-87) and the chain emits `pqc_hybrid_verify: verified`.
- **Spending limits and smart-account rules**: an authenticator rule allows
  exactly one call (`send`), plus the vault's own per-payment and daily caps
  per category.
- **Scoped EVM window**: deploys and vault calls run inside a window opened
  with a hybrid-signed transaction (600 blocks, 5 txs, value-capped).
- **Authenticated messaging**: owner instructions (rule changes, withdrawals)
  are signed messages verified on chain; the message binds chain id, vault,
  recipient, amount, category and nonce, so a signature works once, on one
  vault, on one chain.

## What it is not

- Not a mainnet product. Testnet only; test QOR has no value.
- Not a custody service. The owner holds the keys; the agent holds no money.
- The agent does not use an LLM at runtime: its decisions are the allowance
  list plus the chain's rules. See [`AI_USAGE.md`](AI_USAGE.md) for what AI
  did and did not do in this build.

## License

MIT. See [`LICENSE`](LICENSE).
