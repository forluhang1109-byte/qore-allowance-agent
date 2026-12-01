# THREAT_MODEL.md — what QoreAllowance stops, and what it does not

## Assumptions

- The owner's **classical (secp256k1) key can leak**. Q-Day is the day a
  quantum computer derives it; a stolen server or a prompt injection is the
  same thing, sooner.
- The owner's **ML-DSA-87 key does not leak**. It lives in the owner's
  wallet (QoreX) or in a throwaway testnet key file the owner controls. If
  it leaks, the vault is lost — see "What it does not stop".
- The **chain is honest**: validators check both signatures on hybrid
  transactions and run the precompiles correctly.

## What it stops

| Attack | Why it fails |
|---|---|
| Agent key stolen, attacker pays 5 QOR (over the 1 QOR per-payment rule) | The authenticator's spending rule is enforced by the chain on every payment. The agent's code has no say in it. |
| Agent key stolen, attacker drains the daily budget in many small payments | The daily cap (3 QOR) is enforced by the chain; the 5th QOR of the day is refused. |
| Agent key stolen, attacker pays an unapproved payee | The vault's category caps refuse disallowed categories; the agent's authenticator is send-only to begin with, and the vault holds the reserve. |
| Agent key stolen, attacker raises the limits | Limits live in the authenticator rule and in the vault contract. Changing a vault cap needs a fresh ML-DSA-87 signature from the guardian. A classical key cannot produce one. |
| Classical key stolen, attacker withdraws from the vault | `withdraw` verifies the guardian's ML-DSA-87 signature with the `pqcVerify` precompile against the key the chain itself holds for the guardian. A forged signature reverts `BadPqcSignature`. |
| Classical key stolen, attacker opens an EVM window and calls the vault directly | Opening a window needs a hybrid-signed transaction (both keys). A classical key alone cannot open one. |
| A withdrawal signature is replayed | The signed message binds chain id, vault address, recipient, amount, category and nonce; the nonce increments before the transfer, so a signature works once. |
| Agent compromised, owner needs to stop it now | One owner transaction revokes the authenticator key; the next payment is refused (`linked key is unbound or revoked`). Worst case loss is one day's cap. |
| A rule-change signature is replayed | Rule changes carry their own `ruleNonce`, incremented on every change. |

## What it does NOT stop

- **A leaked ML-DSA-87 guardian key.** Whoever holds it can withdraw and
  change caps. Mitigation: the guardian key lives in the owner's wallet, the
  vault holds only an allowance reserve (not life savings), and the per-day
  caps bound the damage per day. Key rotation on chain is picked up
  automatically (the vault reads the key from the chain's registry on every
  call), so the owner can rotate after a suspected leak.
- **A compromised owner account (both keys).** The vault trusts the
  guardian's keys entirely. There is no multi-sig or timelock in this
  version.
- **The agent's gas wallet being drained.** The gas wallet holds a few
  QOR for fees (5 QOR funded in the demo); an attacker with the agent key
  could burn it on fees. It never holds the owner's money.
- **Denial of service.** Anyone can submit transactions; the chain's fees
  are the only rate limit. The vault has no allowlist on who may *submit*.
- **Bugs in the vault contract.** The contract is small (one file, ~140
  lines) and covered by 45 Foundry tests, but it has not had a professional
  audit. Testnet only.
- **The agent's allowance list being wrong.** `allowance.json` is data the
  owner writes. The chain enforces caps, not judgement: a wrong payee under
  the cap still gets paid.

## Honest labels

- Agent payments (native lane) are **hybrid-signed**: `pqc_hybrid_verify:
  verified` on chain. Check with `node check.mjs <tx hash>`.
- Vault withdrawals (EVM lane) carry **no post-quantum signature on the
  transaction itself** — EVM transactions are classical. Their protection is
  the vault contract, which checks an ML-DSA-87 signature itself, plus the
  scoped EVM window the transaction runs inside. `qore-cli pq status` will
  report `tier: classical, reason: evm_lane` for these; that is the honest
  answer, not a failure.
