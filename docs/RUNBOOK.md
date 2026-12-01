# RUNBOOK.md — live testnet run (human operator)

The faucet needs a Dashboard sign-in, so this part is done by the human
operator in a browser + terminal. Everything is testnet-only; use throwaway
accounts and never a mainnet key. Budget: about 60–90 minutes.

## 0. Prereqs

- Node.js 22+, pnpm, Foundry (`forge`, `cast`). This repo's
  `contracts/package.json` and `agent/package.json` list the rest.
- A QoreX wallet on testnet (diana) for the registered guardian address,
  and the fest registration (GitHub + X + QoreX address) already done.

## 1. Faucet (browser)

1. Open https://dashboard.qorechain.io/faucet and sign in.
2. Generate the throwaway accounts first (terminal):
   ```sh
   cd agent && npm install
   node agent.mjs owner-init    # prints the owner qor1 address
   node agent.mjs init          # prints the gas wallet qor1 address
   ```
3. Paste each `qor1...` address into the faucet, **Request Tokens**.
   Each claim pays 100 QOR (+ 1000 fUSD, 0.5 fETH, 0.02 fBTC), once per
   24 h per account. The owner needs a few QOR for the allowance; the gas
   wallet needs ~3 QOR for fees.
4. Check: `node agent.mjs balance` — both should show QOR.

## 2. Agent: register keys, link, run

```sh
cd agent
node agent.mjs register owner   # ML-DSA-87 key, once (classical-signed)
node agent.mjs register gas
node agent.mjs link 1 3         # 1 QOR per payment, 3 QOR per day, 24 h
node agent.mjs rules            # read back what the chain enforces
node agent.mjs run              # 5 items: expect 3 PAID, 2 REFUSED BY THE CHAIN
```

Record every transaction hash for `docs/DEMO.md`. Verify one with:
```sh
node check.mjs <tx hash>        # expect tier: pqc (hybrid ML-DSA-87 verified)
```

## 3. Vault: deploy, set caps, attack, withdraw

```sh
cd ../contracts && pnpm install
cp .env.example .env
# In .env set QORE_MNEMONIC to the SAME mnemonic as agent/owner.env
# and PRIVATE_KEY to that account's 0x secp256k1 key:
#   cast wallet private-key --mnemonic "<mnemonic>"   (or derive it from the agent)
pnpm window register            # if not done in step 2 (same account)
pnpm window:scoped              # open a 600-block / 5-tx window, hybrid-signed
# wait ~10 s
pnpm deploy:testnet             # note the AllowanceVault address
pnpm vault status
pnpm vault set-category hosting 1 3 1
pnpm vault set-category tools 0.5 1 1
# food stays blocked (default)
pnpm vault attack <any-0x-address> 0.5 hosting   # expect BLOCKED: BadPqcSignature
pnpm vault withdraw <any-0x-address> 0.5 hosting # expect WITHDRAWN + explorer link
```

Put the vault address in `SUBMISSION.md`, `README.md`, and
`apps/qore-allowance-web/.env` as `VITE_VAULT_ADDRESS=0x…`, then
`npm run build` in `apps/qore-allowance-web` to confirm the dashboard reads it.

## 4. Q-Day drill

```sh
cd ../agent && node drill.mjs   # expect 4/4 attacks refused, exit 0
# The drill revokes the agent at the end; re-link to demo again:
node agent.mjs link 1 3
```

## 5. Video (≤ 3 minutes)

Record the terminal: `agent.mjs run` (3 paid / 2 refused), `vault attack`
(blocked), `vault withdraw` (paid), `drill.mjs` (4/4 refused). Show the
explorer link for one payment. No keys on screen: the scripts never print
key material, but keep `.env` files closed.

## 6. Submit

1. Create the public GitHub repo (MIT licence) and push this folder.
2. On build.qorechain.io: fill in the project page (repo link, cover image,
   video, testnet addresses — vault + owner — then **Check again**).
3. Confirm the registration is complete (GitHub + X + QoreX address).
4. Submit before **2026-12-02 23:59 UTC (2026-12-03 07:59 CST)**.

## If something goes wrong

| Symptom | Fix |
|---|---|
| `REFUSED: Missing or invalid parameters` on deploy/withdraw | No live EVM window: `pnpm window status`, then `pnpm window:scoped`, wait ~10 s |
| `does not exist on chain yet` | Account has no QOR yet: faucet (step 1) |
| `PQC key: not registered` | `node agent.mjs register owner` / `pnpm window register` |
| `GuardianKeyNotRegistered` | Guardian has no ML-DSA-87 key: register it |
| `No vault yet` | Deploy first, or set `VAULT_ADDRESS` in `.env` |
| Faucet says rate limited | One claim per 24 h per account; use the other account or wait |
