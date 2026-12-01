# CHAIN_NOTES.md — what the live testnet run taught us

Everything below was observed while building and demoing QoreAllowance on
`qorechain-diana` (2026-12-01). No finding here is inferred from the docs
alone: each one names the transaction, command or check that showed it.
Where a number comes from the docs, it says so.

## 1. The drill's first run crashed on decimal QOR — `BigInt("0.1")` throws

`node drill.mjs` stopped at attack 4 (pay 0.1 QOR after revoke) with a script
error, not a chain refusal: `BigInt("0.1")` throws, because `BigInt` only
parses integer strings. The agent's `toUqor` in `agent.mjs` already parsed
decimals, but `drill.mjs` had its own unvalidated copy. Fixed by parsing
decimal QOR into integer uqor, re-linking the agent and re-running the drill
clean (4/4 refused, exit 0). The parsing now exists in exactly one place,
`agent/lib.mjs`, imported by both scripts — so the two can never drift apart
again. Lesson: any amount that reaches `BigInt` must go through the one
validated converter; a second copy is a second bug.

## 2. The Cosmos REST indexer lags recent blocks — "not found (yet)" is not a failure

`node check.mjs <tx hash>` looks a transaction up through
`api-testnet.qore.host`, and during the live run it reported "not found on
chain (yet)" for the agent payments even though they had been confirmed. The
payments were verified live at broadcast time by the SDK (every paid item
carried a `pqc_hybrid_verify: verified` event in the broadcast response), and
the EVM vault transactions were confirmed independently with `cast receipt`
against `https://evm-testnet.qore.host` (withdrawal: block 11062556, status
success). Checked again later, the same payment transactions were indexed:
hosting payment `13570C11…971A5` at height 11062470, code 0, hybrid verified;
the refused design-tool payment `26DA299E…3B0B` at height 11062477, code 0,
hybrid verified. Rule for builders: a "not found" from the REST indexer
right after broadcast means "not indexed yet", not "did not happen". Verify
from the broadcast response, wait and re-check, or confirm EVM transactions
by receipt — do not treat the first lookup as the verdict.

## 3. ML-DSA-87 key registration cost 0.12 QOR as observed (docs say ~0.09)

The owner's key-registration transaction
`55C631DED01981716511FBEE767E602368D0B80AB39413022247AD84A9F98312`
(height 11062451, code 0) declared a fee of 120,000 uqor = 0.12 QOR, with
298,396 gas used of an 800,000 limit. That fee comes from our broadcaster's
rate (0.15 uqor per gas unit, simulated gas × 1.4 buffer), so the exact
number depends on the broadcaster — but the order of magnitude matches the
docs' "about 0.09 QOR" for a first transaction, and 100 faucet QOR is plenty
for the whole demo (the live run spent a few QOR in total, including the
1 QOR vault deposit).

## 4. QoreX on iOS requires account sign-in before wallet creation

The docs describe QoreX as needing no account, but the installed iOS app
would not create a wallet until signed in. The sign-in is an account layer
only (handle, Dashboard, payment requests) and never touches wallet keys:
the wallet is still created locally with a 24-word recovery phrase. Builders
should not assume a fresh user can create a wallet without an account, and
should never ask a user to import a real seed phrase into a testnet wallet.

## 5. The faucet's double cooldown shaped how we funded the demo

The faucet pays 100 QOR once every 24 hours per account **and** per address
(docs). After claiming for the registered QoreX address, the two throwaway
demo accounts (owner, gas) were funded by transfer from that wallet instead
(10 QOR + 5 QOR) rather than a second faucet claim. For a demo with several
throwaway accounts, plan one funded wallet and transfer out of it — do not
assume each new address gets its own faucet claim from the same account.

## 6. The EVM RPC allows browser reads; the REST API does not

`https://evm-testnet.qore.host` answers OPTIONS with
`access-control-allow-origin: *`, so the dashboard reads the vault live from
any browser (verified with curl; the dashboard does this on load). The public
REST API sends no CORS headers, so the dashboard's REST balance lookup only
works through the Vite dev proxy (`/lcd` → `api-testnet.qore.host`). A
statically hosted build can read EVM state directly but needs a proxy (or a
backend) for REST calls.

## 7. Vault calls run inside a scoped EVM window, opened first

The vault deploy and calls ran inside a window opened with a hybrid-signed
transaction (600 blocks / 5 txs / 5,000,000 uqor): tx
`C61FB13A0EDA0D35A0D6D7BBBA281157EB55C124B613D66CF67C8F81B4CAE7D0`. The
window is per-account and value-capped, so a deploy that needs more than the
window allows must open a bigger one first — the window is part of the
deployment procedure, not an afterthought.

## 8. A forged-signature refusal never becomes a failed on-chain transaction

The vault attack (a withdrawal with a forged ML-DSA-87 signature) was
refused at simulation time: `simulateContract` reverted `BadPqcSignature`
locally, so no transaction was broadcast. The same holds for the drill's
vault attacks (2 and 3). The refusal is real — the precompile reverts — but
there is no mined failed transaction to point at; the evidence is the
simulation revert against the deployed vault
`0xa63fAccD00B803fE6CF7d54E4ebfB9ED634f715f`. Judges checking the attack
should re-run the simulation, not look for a failed tx.

## 9. The authenticator link expires on chain — and re-linking is one command

The agent link from the live run (1 QOR/payment, 3 QOR/day, 24 h) expires
2026-12-02 02:26 UTC; after expiry the agent key cannot pay, exactly as
after a revoke (drill attack 4). The demo state was restored after the
drill by re-linking (`node agent.mjs link 1 3`, tx
`374C9EA98E7511071E2E6D0E1708ADE97A8F71F4BE85B53300427DB0A1A378C4`).
Expiry is enforced by the chain, not by the agent — the agent never has to
remember to stop.

## 10. The vault has no zero-amount guard (contract behaviour, tested)

A 0 QOR withdrawal with a valid guardian signature succeeds: it is a no-op
that still consumes a nonce (`testWithdrawZeroAmount` in
`contracts/test/AllowanceVaultEdge.t.sol`). Nothing in the live run hit
this — it is a deliberate edge the tests pin down, so the behaviour is
explicit rather than accidental. If a future version should reject zero
amounts, the test names the place to change.
