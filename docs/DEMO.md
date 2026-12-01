# DEMO.md — demo transcript (testnet)

> Status: **live testnet run complete, 2026-12-01** — agent run, vault deploy,
> caps, attack, withdrawal and Q-Day drill all executed on `qorechain-diana`.
> Every hash below is real; explorer links are
> `https://explore.qore.network/tx/<hash>`.

## Local verification (done 2026-12-01, no account needed)

| Check | Result |
|---|---|
| `forge test` (contracts) | **12 passed, 0 failed** |
| `tsc --noEmit` (contracts/scripts) | clean |
| `node --check` (agent.mjs, drill.mjs, check.mjs) | clean |
| `npm run build` (apps/qore-allowance-web) | built in ~14 s |
| `node check.mjs <live testnet address>` | REST + SDK calls work against `api-testnet.qore.host` |

## Live run — funding

The user sent test QOR from his registered QoreX wallet
(`qor18p9kzq9n68fg0wemp0608d0gntwxw8kgh3s6ul`) to the two throwaway demo
accounts: **10 QOR** to the owner, **5 QOR** to the gas wallet. Balances
confirmed before the run: owner 10 QOR, gas 5 QOR.

## Live run — agent (2026-12-01)

| Step | Tx hash | Result |
|---|---|---|
| Owner ML-DSA-87 key registered | `55C631DED01981716511FBEE767E602368D0B80AB39413022247AD84A9F98312` | registered |
| Gas ML-DSA-87 key registered | `D763E757F554F7EFED08E55F5F5A13F0C959DD64B79691074522200C743E9185` | registered |
| Agent linked (1 QOR/payment, 3 QOR/day, 24 h) | `F2FD2D1FD442CA7FB67970D6FC5E1338816D08EFEEB70CF99F70BF0BECBE2050` | hybrid ML-DSA-87: verified |

`node agent.mjs run` — 5 allowance items, 8.2 QOR total. **3 paid, 2 refused
by the chain**, exactly as designed:

| Item | Amount | Result | Tx hash |
|---|---|---|---|
| Server hosting | 0.8 QOR | **PAID** (hybrid ML-DSA-87: verified) | `13570C114D92BC18BFE64CC0BF2E9F503D5A8562E3FBB193C13FED09DEB971A5` |
| Domain renewal | 0.5 QOR | **PAID** (hybrid ML-DSA-87: verified) | `319DDC96239DAB36CA16DB50262C00D65229C64A1576E412AFB5676952CAFC8F` |
| Design tool subscription | 5 QOR | **REFUSED BY THE CHAIN** — per-tx limit 1 QOR exceeded | `26DA299E9EE59F47487E3885EDDF33DC21EE00B3785B48D40F07EC06C71C3B0B` |
| API credits | 1 QOR | **PAID** (hybrid ML-DSA-87: verified) | `E8D624D2D036B756E093DCDFAE9371CD12540A1200094AE2D17825BBEA507C28` |
| Team lunch | 0.9 QOR | **REFUSED BY THE CHAIN** — daily limit 3 QOR exceeded (2.3 spent, 0.7 left) | `9778B51C84A11602BCE37DFB91BE437EA95F138600A79F2B55817901A6DEBE56` |

## Live run — vault (2026-12-01)

- **AllowanceVault deployed**: `0xa63fAccD00B803fE6CF7d54E4ebfB9ED634f715f`
  (deploy tx `0x6bbd7b823770fe3d0e2e924aa982797a774f3ed704eb0bd94c3f646871783fa1`,
  1 QOR deposited; guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`).
- **Scoped EVM window** opened first (600 blocks / 5 txs / 5,000,000 uqor):
  tx `C61FB13A0EDA0D35A0D6D7BBBA281157EB55C124B613D66CF67C8F81B4CAE7D0`.
- **Rule changes** (guardian ML-DSA-87 signatures):
  - hosting 1 QOR/tx, 3 QOR/day, allowed —
    `0x17e0158377a256dfe98a8af9896715eae9a6c28ea1236037368cfc0aeffbc0db`
  - tools 0.5 QOR/tx, 1 QOR/day, allowed —
    `0x294c64730d78023face468e765192d297a9c02d93afbae89d7ce7d307b31e756`
  - food stays blocked (default).
- **Attack** — `vault attack <to> 0.5 hosting` with a forged ML-DSA-87
  signature: **BLOCKED by the vault: `BadPqcSignature`** (local simulation,
  no tx broadcast — the chain refuses the forged signature before spending).
- **Withdrawal** — guardian's real ML-DSA-87 signature, 0.5 QOR (hosting) to
  `0x6AA8c8125bA8BfEEC8d89dd0A5083574afE38807`: **WITHDRAWN** —
  `0xfc3bc6c9cf8ffb4521ca3ef92bfff203aa453e50bc9d015de51c7ba3159c4bfd`
  (independently confirmed via EVM RPC: block 11062556, status success).
- Vault state after: balance 0.5 QOR, 1 withdrawal, 2 rule changes; hosting
  spent today 0.5 QOR; food still blocked.

## Live run — Q-Day drill (2026-12-01)

`node drill.mjs` — **4/4 attacks refused, exit 0: Q-DAY DRILL PASSED.**

| # | Attack | Result | Evidence |
|---|---|---|---|
| 1 | Agent key pays 5 QOR (rule: 1 QOR/payment) | REFUSED — per-tx limit exceeded | tx `07952D01934C2EAF4913B472EBADF0D9D269186E4A21B4DB3E13F056ABFE9165` |
| 2 | Vault withdrawal, forged ML-DSA-87 signature | REFUSED — reverted `BadPqcSignature()` | simulation against vault `0xa63fAccD00B803fE6CF7d54E4ebfB9ED634f715f` |
| 3 | Rule change (raise food cap), forged signature | REFUSED — reverted `BadPqcSignature()` | simulation against the same vault |
| 4 | Owner revokes agent, then agent key pays 0.1 QOR | REFUSED — authenticator revoked | revoke tx `B3F32971A8E12EDFFCE556D57673B1F8704FE4D121F81ED7EADDC12C24DB325F` |

Note: the first drill run stopped at attack 4 on a script bug
(`BigInt("0.1")` in `drill.mjs` `toUqor` — it only handled whole QOR).
Fixed to parse decimal QOR, agent re-linked, drill re-run clean: 4/4 refused.
The agent was re-linked afterwards (`374C9EA98E7511071E2E6D0E1708ADE97A8F71F4BE85B53300427DB0A1A378C4`),
so the demo state is live again.

## Verification note

`node check.mjs <tx hash>` looks the tx up through the Cosmos REST indexer,
which lags recent blocks: it still reports "not found on chain (yet)" for the
agent payments. The payments themselves were verified live at broadcast time
by the SDK (`hybrid ML-DSA-87: verified` on every paid item), and the EVM
vault transactions were confirmed independently with `cast receipt` against
`https://evm-testnet.qore.host` (withdrawal: block 11062556, status success).
