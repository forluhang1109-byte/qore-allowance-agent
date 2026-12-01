// check.mjs - read-only verification of what the demo did on chain.
//
//   node check.mjs <tx hash or address> [...]
//
// For a transaction hash it reports the chain code and whether the
// transaction carried a verified hybrid ML-DSA-87 signature
// (pqc_hybrid_verify event). For an address it reports the registered
// post-quantum key and the live EVM window. With VAULT_ADDRESS set it also
// reads the vault's guardian, nonce and category caps. Nothing here signs,
// holds keys or broadcasts — it only reads.
import { createPublicClient, defineChain, http, parseAbi, formatEther } from "viem";
import { fetchPqcStatus } from "@qorechain/sdk";
import { evmWindowStatus } from "@qorechain/evm";

const REST = process.env.QORE_REST ?? "https://api-testnet.qore.host";
const EXPLORER = "https://explore.qore.network/tx/";

const diana = defineChain({
  id: 9800,
  name: "QoreChain Testnet",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: ["https://evm-testnet.qore.host"] } },
});
const vaultAbi = parseAbi([
  "function guardian() view returns (address)",
  "function nonce() view returns (uint256)",
  "function ruleNonce() view returns (uint256)",
  "function categories(uint8) view returns (bool allowed, uint256 perTxCap, uint256 dailyCap)",
]);

async function getJson(path) {
  const r = await fetch(`${REST}${path}`);
  return r.status === 200 ? r.json() : null;
}

async function checkTx(hash) {
  const t = await getJson(`/cosmos/tx/v1beta1/txs/${hash}`);
  if (!t) { console.log(`${hash}: not found on chain (yet)`); return; }
  const ev = t.tx_response.events.filter((e) => e.type === "pqc_hybrid_verify")
    .map((e) => Object.fromEntries(e.attributes.map((x) => [x.key, x.value])));
  const tier = ev.length ? (ev.some((e) => e.status === "verified") ? "pqc (hybrid ML-DSA-87 verified)" : "checked, not verified") : "classical (no PQ signature)";
  console.log(`${hash}:`);
  console.log(`  code ${t.tx_response.code} (${t.tx_response.code === 0 ? "ok" : "failed"})  tier: ${tier}`);
  console.log(`  ${EXPLORER}${hash}`);
}

async function checkAddress(addr) {
  const pqc = await fetchPqcStatus({ rest: REST, address: addr });
  const w = await evmWindowStatus({ rest: REST, address: addr });
  console.log(`${addr}:`);
  console.log(`  PQC key: ${pqc.registered ? "registered" : "not registered"}${pqc.registered ? `, possession proven: ${pqc.possessionProven ?? "unknown"}` : ""}`);
  console.log(`  EVM window: ${w.found ? (w.live ? `live, ${w.remainingBlocks} blocks, ${w.remainingTxs} txs, ${w.remainingValue} uqor left` : "not usable") : "none"}`);
}

async function checkVault() {
  const vault = (process.env.VAULT_ADDRESS ?? "").trim();
  if (!vault) return;
  const pub = createPublicClient({ chain: diana, transport: http() });
  const [bal, guardian, n, rn] = await Promise.all([
    pub.getBalance({ address: vault }),
    pub.readContract({ address: vault, abi: vaultAbi, functionName: "guardian" }),
    pub.readContract({ address: vault, abi: vaultAbi, functionName: "nonce" }),
    pub.readContract({ address: vault, abi: vaultAbi, functionName: "ruleNonce" }),
  ]);
  console.log(`vault ${vault}:`);
  console.log(`  balance ${formatEther(bal)} QOR, guardian ${guardian}, withdrawals ${n}, rule changes ${rn}`);
  for (const [id, name] of [[1, "hosting"], [2, "tools"], [3, "food"]]) {
    const [allowed, perTx, daily] = await pub.readContract({ address: vault, abi: vaultAbi, functionName: "categories", args: [id] });
    console.log(`  ${name}: ${allowed ? "allowed" : "blocked"}, per tx ${formatEther(perTx)} QOR, per day ${formatEther(daily)} QOR`);
  }
}

async function main() {
  const targets = process.argv.slice(2);
  if (!targets.length) {
    console.log("Usage: node check.mjs <tx hash or address> [...]");
    console.log("With VAULT_ADDRESS set, the vault state is printed too.");
    process.exit(1);
  }
  for (const t of targets) {
    if (/^0x[0-9a-fA-F]{64}$/.test(t)) await checkTx(t);
    else await checkAddress(t);
    console.log("");
  }
  await checkVault();
}

main().catch((e) => { console.error(`error: ${e?.message ?? e}`); process.exitCode = 1; });
