// drill.mjs - the Q-Day drill for QoreAllowance.
//
// Q-Day is the day a quantum computer derives every secp256k1 key. This
// drill assumes the worst has already happened: the attacker holds the
// agent's classical keys (and, for the vault attacks, a secp256k1 key that
// can send transactions). Every attack below MUST be refused by the chain.
// A single success means the drill FAILED.
//
// Run after the normal demo (agent linked, vault deployed):
//   node drill.mjs
// It ends by revoking the agent; re-link with `node agent.mjs link 1 3`
// to demo again.
//
// Attacks:
//   1. Agent key pays 5 QOR (over the 1 QOR per-payment rule) -> refused.
//   2. Vault withdrawal with a forged ML-DSA-87 signature -> refused.
//   3. Rule change (raise the food cap) with a forged signature -> refused.
//   4. Agent key pays after the owner revokes it -> refused.
//
// The vault address comes from VAULT_ADDRESS, or from the contracts
// broadcast file (../contracts/broadcast/Deploy.s.sol/9800/run-latest.json).
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { StargateClient } from "@cosmjs/stargate";
import { ed25519 } from "@noble/curves/ed25519";
import { createPublicClient, defineChain, http, parseAbi, parseEther, toHex } from "viem";
import {
  EthNativeSigner, deriveUnifiedAccount, fetchPqcStatus,
  signAuthenticatorLinkEd25519, linkAuthenticatorMsgs, revokeAuthenticatorMsg,
  buildPhantomExecuteCosmos, fetchAuthNonce, generatePqcKeypair, pqcSign,
  decodeAuthenticatorExecutions,
} from "@qorechain/sdk";

const CHAIN_ID = "qorechain-diana";
const REST = process.env.QORE_REST ?? "https://api-testnet.qore.host";
const RPC = process.env.QORE_RPC ?? "https://rpc-testnet.qore.host";
const EXPLORER = "https://explore.qore.network/tx/";
const DIR = process.env.QDAY_DIR ?? join(homedir(), ".config", "qore-allowance");
const OWNER_ENV = process.env.OWNER_ENV ?? join(DIR, "owner.env");
const AGENT_ENV = process.env.AGENT_ENV ?? join(DIR, "agent.env");

const diana = defineChain({
  id: 9800,
  name: "QoreChain Testnet",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: ["https://evm-testnet.qore.host"] } },
});
const vaultAbi = parseAbi([
  "function nonce() view returns (uint256)",
  "function ruleNonce() view returns (uint256)",
  "function withdrawalMessage(address to, uint256 amount, uint8 category, uint256 nonce) view returns (bytes)",
  "function ruleMessage(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, uint256 ruleNonce) view returns (bytes)",
  "function withdraw(address to, uint256 amount, uint8 category, bytes sig)",
  "function setCategory(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, bytes sig)",
  "error BadPqcSignature()",
]);

const readEnv = (file) => {
  if (!existsSync(file)) throw new Error(`missing ${file}: run "node agent.mjs ${file === AGENT_ENV ? "init" : "owner-init"}" first`);
  return Object.fromEntries(readFileSync(file, "utf8").split("\n").filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"(.*)"$/, "$1")]));
};
const hex = (b) => Buffer.from(b).toString("hex");
const toUqor = (qor) => {
  const [i, f = ""] = String(qor).split(".");
  return (BigInt(i || "0") * 1000000n + BigInt((f + "000000").slice(0, 6) || "0")).toString();
};

const owner = async () => deriveUnifiedAccount(readEnv(OWNER_ENV).QORE_MNEMONIC, 0);
const gas = async () => deriveUnifiedAccount(readEnv(AGENT_ENV).GAS_MNEMONIC, 0);
const agentKey = () => {
  const sk = Uint8Array.from(Buffer.from(readEnv(AGENT_ENV).AGENT_ED25519_KEY, "hex"));
  const pk = ed25519.getPublicKey(sk);
  return { sk, pk, wallet: { publicKey: pk, async signMessage(m) { return { signature: ed25519.sign(m, sk) }; } } };
};

function vaultAddress() {
  if (process.env.VAULT_ADDRESS?.trim()) return process.env.VAULT_ADDRESS.trim();
  const here = dirname(fileURLToPath(import.meta.url));
  const f = join(here, "..", "contracts", "broadcast", "Deploy.s.sol", "9800", "run-latest.json");
  if (existsSync(f)) {
    const run = JSON.parse(readFileSync(f, "utf8"));
    return run.transactions?.find((t) => t.contractName === "AllowanceVault")?.contractAddress ?? "";
  }
  return "";
}

async function getJson(path) {
  const r = await fetch(`${REST}${path}`);
  return r.status === 200 ? r.json() : null;
}
async function broadcast(acc, messages, memo, mode = "hybrid") {
  const a = await getJson(`/cosmos/auth/v1beta1/accounts/${acc.cosmos}`);
  const base = a?.account?.base_account ?? a?.account ?? {};
  const signer = new EthNativeSigner(acc, { signMode: mode, rest: REST });
  const transport = await StargateClient.connect(RPC);
  const req = { chainId: CHAIN_ID, accountNumber: BigInt(base.account_number ?? 0), sequence: BigInt(base.sequence ?? 0), memo, messages };
  try {
    const fee = { amount: [{ denom: "uqor", amount: "120000" }], gas: "800000" };
    return await signer.signAndBroadcast(transport, { ...req, fee });
  } finally { transport.disconnect(); }
}
async function onChain(hash) {
  for (let i = 0; i < 20; i++) {
    const t = await getJson(`/cosmos/tx/v1beta1/txs/${hash}`);
    if (t) return { code: t.tx_response.code, events: t.tx_response.events };
    await new Promise((s) => setTimeout(s, 3000));
  }
  return null;
}
const results = [];
const record = (name, refused, detail) => {
  results.push({ name, refused, detail });
  console.log(`  ${refused ? "REFUSED (good)" : "SUCCEEDED (BAD)"}  ${name}`);
  if (detail) console.log(`      ${detail}`);
};

async function attemptPay(to, qor, memo) {
  const o = await owner(), g = await gas(), k = agentKey();
  const { nonce } = await fetchAuthNonce({ rest: REST, address: o.cosmos, pubkey: k.pk });
  const msg = await buildPhantomExecuteCosmos({ wallet: k.wallet, relayer: g.cosmos, chainId: CHAIN_ID, account: o.cosmos, to, amount: `${toUqor(qor)}uqor`, nonce });
  let res;
  try {
    res = await broadcast(g, [msg], memo);
  } catch (e) {
    return { refused: true, detail: String(e?.message ?? e).slice(0, 200) };
  }
  if (res.code) return { refused: true, detail: `chain code ${res.code}: ${res.rawLog}` };
  const c = await onChain(res.transactionHash);
  const [x] = decodeAuthenticatorExecutions({ msgResponses: res.msgResponses ?? [], events: c?.events ?? res.events ?? [] }, [msg]);
  if (x && !x.success) return { refused: true, detail: `${x.reason || x.vmError || "execution failed"} — ${EXPLORER}${res.transactionHash}` };
  return { refused: false, detail: `PAID — ${EXPLORER}${res.transactionHash}` };
}

async function main() {
  console.log("Q-Day drill: the attacker already holds the classical keys.\nEvery attack below must be REFUSED by the chain.\n");
  const o = await owner();
  const victim = (await gas()).cosmos; // any address works as the payee

  // 1. Over-cap payment through the agent key.
  console.log("1. Agent key pays 5 QOR (rule: 1 QOR per payment)");
  const a1 = await attemptPay(victim, "5", "drill: over-cap pay");
  record("over-cap payment via agent key", a1.refused, a1.detail);

  // 2 + 3. Vault attacks (simulated: nothing is spent).
  const vault = vaultAddress();
  if (!vault) {
    console.log("2. (skipped: no vault deployed — set VAULT_ADDRESS)");
    console.log("3. (skipped: no vault deployed — set VAULT_ADDRESS)");
  } else {
    const pub = createPublicClient({ chain: diana, transport: http() });
    const attacker = (await gas()).evm;
    // 2. Forged ML-DSA-87 signature on a withdrawal.
    console.log("2. Vault withdrawal with a forged ML-DSA-87 signature");
    const n = await pub.readContract({ address: vault, abi: vaultAbi, functionName: "nonce" });
    const message = await pub.readContract({ address: vault, abi: vaultAbi, functionName: "withdrawalMessage", args: [attacker, parseEther("0.5"), 1, n] });
    const forged = pqcSign(generatePqcKeypair().secretKey, Uint8Array.from(Buffer.from(message.slice(2), "hex")));
    try {
      await pub.simulateContract({ account: attacker, address: vault, abi: vaultAbi, functionName: "withdraw", args: [attacker, parseEther("0.5"), 1, toHex(forged)], gas: 1_000_000n });
      record("vault withdrawal, forged PQ signature", false, "simulation passed (BAD)");
    } catch (e) {
      record("vault withdrawal, forged PQ signature", true, String(e?.message ?? e).match(/BadPqcSignature|reverted[^,]*/)?.[0] ?? "reverted");
    }
    // 3. Forged signature on a rule change (raise the food cap).
    console.log("3. Rule change (raise food cap) with a forged ML-DSA-87 signature");
    const rn = await pub.readContract({ address: vault, abi: vaultAbi, functionName: "ruleNonce" });
    const rmsg = await pub.readContract({ address: vault, abi: vaultAbi, functionName: "ruleMessage", args: [3, parseEther("10"), parseEther("10"), true, rn] });
    const forgedRule = pqcSign(generatePqcKeypair().secretKey, Uint8Array.from(Buffer.from(rmsg.slice(2), "hex")));
    try {
      await pub.simulateContract({ account: attacker, address: vault, abi: vaultAbi, functionName: "setCategory", args: [3, parseEther("10"), parseEther("10"), true, toHex(forgedRule)], gas: 1_000_000n });
      record("rule change, forged PQ signature", false, "simulation passed (BAD)");
    } catch (e) {
      record("rule change, forged PQ signature", true, String(e?.message ?? e).match(/BadPqcSignature|reverted[^,]*/)?.[0] ?? "reverted");
    }
  }

  // 4. Revoke, then pay again.
  console.log("4. Owner revokes the agent, then the agent key pays 0.1 QOR");
  const k = agentKey();
  const res = await broadcast(o, [revokeAuthenticatorMsg({ owner: o.cosmos, scheme: "ed25519", pubkey: k.pk })], "drill: revoke agent");
  console.log(`  agent revoked  ${res.transactionHash}`);
  const a4 = await attemptPay(victim, "0.1", "drill: pay after revoke");
  record("payment after revoke", a4.refused, a4.detail);

  const failed = results.filter((r) => !r.refused);
  console.log(`\ndrill: ${results.length - failed.length}/${results.length} attacks refused. ${failed.length === 0 ? "Q-DAY DRILL PASSED — a stolen classical key gets nothing." : "DRILL FAILED — an attack succeeded."}`);
  console.log("Note: the agent is now revoked. Re-link with: node agent.mjs link 1 3");
  process.exitCode = failed.length === 0 ? 0 : 1;
}

main().catch((e) => { console.error(`error: ${e?.message ?? e}`); process.exitCode = 1; });
