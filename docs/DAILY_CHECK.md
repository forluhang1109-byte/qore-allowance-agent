# DAILY_CHECK.md — daily live verification log

> The daily GitHub Actions check ([`daily-agent-check.yml`](../.github/workflows/daily-agent-check.yml)) reads the live vault from the public EVM RPC, verifies it against the recorded run in [`DEMO.md`](DEMO.md), simulates the allowance against the live state, and runs the local Q-Day drill — all read-only, no keys, no transactions. Entries are appended at the end, newest last. A `FAIL` here means the chain disagreed with the recorded run or an attack simulation succeeded; it never means a payment happened.

## 2026-12-01 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0.5 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Note**: hosting spent 0.5 QOR today — a vault withdrawal happened today (the guardian's own action, not an attack).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-02 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-04 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-05 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-06 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-07 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-08 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-09 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-10 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-11 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-12 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-13 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-14 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-15 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-16 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-17 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-18 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-19 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-20 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-21 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-22 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-23 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-24 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-25 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
## 2026-12-26 (UTC)

- **Vault (live, EVM RPC `https://evm-testnet.qore.host`)**: balance 0.5 QOR, guardian `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`, withdrawals 1, rule changes 2.
- **Categories (live)**: hosting allowed, 1 QOR/tx, 3 QOR/day, spent today 0 QOR; tools allowed, 0.5 QOR/tx, 1 QOR/day, spent today 0 QOR; food blocked, 0 QOR/tx, 0 QOR/day, spent today 0 QOR.
- guardian matches the recorded run: ✓ — `0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7`
- hosting caps match the recorded run: ✓ — allowed true, 1/3 QOR (recorded true, 1/3)
- tools caps match the recorded run: ✓ — allowed true, 0.5/1 QOR (recorded true, 0.5/1)
- food caps match the recorded run: ✓ — allowed false, 0/0 QOR (recorded false, 0/0)
- withdrawal nonce is at least the recorded count: ✓ — 1 (recorded 1)
- rule-change nonce is at least the recorded count: ✓ — 2 (recorded 2)
- **Vault simulation (live spent today, vault's per-category caps)**: 2 paid / 3 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-tx 0.5 QOR exceeded), API credits REFUSED (per-tx 0.5 QOR exceeded), Team lunch REFUSED (food blocked). Local simulation, not a payment.
- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: 3 paid / 2 refused — Server hosting PAID, Domain renewal PAID, Design tool subscription REFUSED (per-payment limit 1 QOR exceeded), API credits PAID, Team lunch REFUSED (category food not allowed). Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).
- **Local Q-Day drill**: 4/4 refused — agent key pays 5 QOR (rule: 1 QOR/payment): REFUSED (per-payment limit 1 QOR exceeded; local simulation of the cap logic); vault withdrawal, forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); rule change (raise food cap), forged ML-DSA-87 signature: REFUSED (reverted BadPqcSignature(); live simulation vs the vault); payment after the owner revokes the agent: REFUSED (all items refused — agent revoked; local simulation of the cap logic).
- **Result: PASS** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own `eth_call` simulation; the simulations are labelled where they are local.
