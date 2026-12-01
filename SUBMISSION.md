# SUBMISSION.md — Build Before Q-Day submission checklist

Track: **Advanced A — Post-Quantum AI Agents**. Deadline: **2026-12-02 23:59 UTC
(2026-12-03 07:59 CST)**.

## Testnet addresses used by this project

| What | Address |
|---|---|
| AllowanceVault (deployed) | `0xa63fAccD00B803fE6CF7d54E4ebfB9ED634f715f` (diana testnet, deployed 2026-12-01; deploy tx `0x6bbd7b823770fe3d0e2e924aa982797a774f3ed704eb0bd94c3f646871783fa1`) |
| Owner / guardian (demo throwaway) | `qor19juhk2k69twv5x2z9yprzzkzhf968n7h4n3mkv` (`0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`) |
| Owner / guardian (registered QoreX address) | `qor18p9kzq9n68fg0wemp0608d0gntwxw8kgh3s6ul` |
| Agent gas wallet | `qor1d25vsyjm4zl7ajxcnhg22zp4wjh78zq8l0y955` (`0x6AA8c8125bA8BfEEC8d89dd0A5083574afE38807`) |
| Allowance payees | see `agent/allowance.json` |

## Submission checklist (fest Rules page)

- [ ] Public GitHub repository, MIT licence (`LICENSE` in repo root)
- [ ] README (`README.md` — what it does, how to run, testnet usage)
- [x] Cover image for the project page (`docs/cover.png`, 2048×1152)
- [x] Video ≤ 3 minutes (demo: agent run + vault attack + drill result — `docs/demo.mp4`, 67 s, real terminal recording of the live testnet re-run)
- [ ] Testnet address(es) listed on the project page (vault + owner; press
      **Check again** after adding any deployer address)
- [ ] Registration complete: GitHub + X + QoreX testnet address connected
- [ ] `AI_USAGE.md` included (for Best AI-Native Build)

## What was verified, and where

- `forge test` — 45 tests pass (12 core: caps, nonces, replay, key state;
  33 edge: cap boundaries to one wei, zero-amount and over-balance
  withdrawals, rule replay, message binding, per-day/per-category
  accounting, event emission, a per-payment cap looser than the daily cap,
  3 fuzz round-trips). No account needed:
  `cd contracts && forge test`.
- `npm test` (agent) — 14 tests pass (amount parsing, allowance.json
  validation, cap-decision rules, vault-simulation rules, live-run
  reproduction 3 paid / 2 refused through the authenticator and 2 paid /
  3 refused through the vault, drill refusal logic). No account needed:
  `cd agent && npm test`.
- `tsc --noEmit` — clean for `contracts/scripts/`.
- `node --check` — clean for `agent/agent.mjs`, `agent/drill.mjs`,
  `agent/check.mjs`.
- `npm run build` — clean for `apps/qore-allowance-web/`.
- Dashboard (`apps/qore-allowance-web/`) — live vault state read from the
  chain on load (balance, caps, spent today) plus the recorded live run
  (agent run table, vault attack, Q-Day drill) with explorer links; falls
  back to the recorded state, labelled, if the live read fails.
- Chain findings (`docs/CHAIN_NOTES.md`) — ten observed findings from the
  live run: the decimal-QOR drill bug, the REST indexer lag, the observed
  0.12 QOR registration fee, QoreX sign-in behaviour, the faucet double
  cooldown, EVM RPC CORS, the scoped-window requirement, and how
  forged-signature refusals manifest.
- Live testnet read-only checks (`agent/check.mjs`) work against
  `api-testnet.qore.host` (verified 2026-12-01).
- **CI** (`.github/workflows/ci.yml`): Foundry tests + agent tests + script
  syntax check + contract scripts typecheck + dashboard build, on every push
  to `main` and every pull request; all four jobs must pass.
- **Daily agent check** (`.github/workflows/daily-agent-check.yml`, 02:00 UTC
  daily; `agent/daily-check.mjs`): read-only — reads the live vault from the
  public EVM RPC, verifies it against the recorded run, simulates the
  allowance against the live state, runs the local Q-Day drill, and appends
  the result to [`docs/DAILY_CHECK.md`](docs/DAILY_CHECK.md). No keys, no
  signing, no transactions. First entry verified locally 2026-12-01: **PASS**
  (vault state matches the recorded run, authenticator simulation 3 paid /
  2 refused, local drill 4/4 refused).
- Live demo (deploy + agent run + drill) — **done on the testnet 2026-12-01**;
  results recorded in [`docs/DEMO.md`](docs/DEMO.md): agent run 3 paid /
  2 refused by the chain; vault attack blocked (`BadPqcSignature`); guardian
  withdrawal paid (block 11062556); Q-Day drill 4/4 refused, exit 0. The
  faucet needs a Dashboard sign-in, so funding was done by the human operator.
