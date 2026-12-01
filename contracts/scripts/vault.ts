/**
 * vault.ts - use a deployed AllowanceVault on the qorechain-diana testnet.
 *
 *   pnpm vault status                              balance, guardian, nonces, categories
 *   pnpm vault set-category <name|id> <perTxQOR> <dailyQOR> <0|1>
 *                                                  guardian changes a cap with ML-DSA-87
 *   pnpm vault withdraw <to> <QOR> <name|id>       guardian pays with ML-DSA-87
 *   pnpm vault attack <to> <QOR> <name|id>         an attacker with the secp256k1 key but
 *                                                  NOT the ML-DSA-87 key tries (simulated)
 *
 * The vault is the one this folder last deployed (or VAULT_ADDRESS from .env).
 * The guardian is the account in .env (QORE_MNEMONIC, or PRIVATE_KEY +
 * QORE_PQC_RECOVERY_CODE), the same account `pnpm window` uses.
 * Categories: 1 hosting, 2 tools, 3 food.
 */
import { createPublicClient, createWalletClient, defineChain, http, parseAbi, parseEther, formatEther, toHex, BaseError, ContractFunctionRevertedError, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { existsSync, readFileSync } from "node:fs";
import { deriveUnifiedAccount, unifiedAccountFromSeed, generatePqcKeypair, pqcSign, fetchPqcStatus } from "@qorechain/sdk";

const diana = defineChain({
  id: 9800,
  name: "QoreChain Testnet",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: ["https://evm-testnet.qore.host"] } },
});
const REST = process.env.QORE_REST_URL?.trim() || "https://api-testnet.qore.host";
const abi = parseAbi([
  "function guardian() view returns (address)",
  "function nonce() view returns (uint256)",
  "function ruleNonce() view returns (uint256)",
  "function categories(uint8) view returns (bool allowed, uint256 perTxCap, uint256 dailyCap)",
  "function spentPerDay(uint8, uint256) view returns (uint256)",
  "function withdrawalMessage(address to, uint256 amount, uint8 category, uint256 nonce) view returns (bytes)",
  "function ruleMessage(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, uint256 ruleNonce) view returns (bytes)",
  "function setCategory(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, bytes sig)",
  "function withdraw(address to, uint256 amount, uint8 category, bytes sig)",
  "error GuardianKeyNotRegistered()",
  "error GuardianKeyNotProven()",
  "error BadPqcSignature()",
  "error TransferFailed()",
  "error CategoryNotAllowed()",
  "error OverPerTxCap()",
  "error OverDailyCap()",
]);

const CATEGORIES: Record<string, number> = { hosting: 1, tools: 2, food: 3 };
const CATEGORY_NAMES: Record<number, string> = { 1: "hosting", 2: "tools", 3: "food" };
const categoryId = (s: string): number => {
  const n = CATEGORIES[s.toLowerCase()] ?? Number(s);
  if (![1, 2, 3].includes(n)) throw new Error(`unknown category "${s}": use hosting, tools or food (1, 2, 3)`);
  return n;
};

function latestDeploy(): string {
  const f = "broadcast/Deploy.s.sol/9800/run-latest.json";
  if (!existsSync(f)) return "";
  const run = JSON.parse(readFileSync(f, "utf8")) as { transactions?: { contractName?: string; contractAddress?: string }[] };
  return run.transactions?.find((t) => t.contractName === "AllowanceVault")?.contractAddress ?? "";
}
const vault = ((process.env.VAULT_ADDRESS ?? "").trim() || latestDeploy()) as Hex;
if (!/^0x[0-9a-fA-F]{40}$/.test(vault)) throw new Error("No vault yet: run pnpm deploy:testnet (or set VAULT_ADDRESS in .env)");
const pub = createPublicClient({ chain: diana, transport: http() });

function why(e: unknown): string {
  if (e instanceof BaseError) {
    const r = e.walk((x) => x instanceof ContractFunctionRevertedError);
    if (r instanceof ContractFunctionRevertedError) return r.data?.errorName ?? r.reason ?? r.shortMessage;
    return e.shortMessage;
  }
  return String(e);
}

const sender = () => {
  const k = process.env.PRIVATE_KEY?.trim();
  if (!k) throw new Error("Set PRIVATE_KEY in .env");
  return privateKeyToAccount(k as Hex);
};

async function guardianAccount() {
  const mnemonic = process.env.QORE_MNEMONIC?.trim();
  if (mnemonic) return deriveUnifiedAccount(mnemonic, 0);
  const key = process.env.PRIVATE_KEY?.trim();
  const recoveryCode = process.env.QORE_PQC_RECOVERY_CODE?.trim();
  if (!key || !recoveryCode) throw new Error("Set QORE_MNEMONIC, or PRIVATE_KEY and QORE_PQC_RECOVERY_CODE, in .env");
  return unifiedAccountFromSeed(Uint8Array.from(Buffer.from(key.slice(2), "hex")), { recoveryCode });
}

async function requireRegisteredGuardian() {
  const g = await guardianAccount();
  const st = await fetchPqcStatus({ rest: REST, address: g.cosmos });
  if (!st.registered) throw new Error(`guardian ${g.cosmos} has no ML-DSA-87 key on chain: pnpm window register`);
  return g;
}

const commands: Record<string, (...a: string[]) => Promise<void>> = {
  async status() {
    const [bal, guardian, n, rn] = await Promise.all([
      pub.getBalance({ address: vault }),
      pub.readContract({ address: vault, abi, functionName: "guardian" }),
      pub.readContract({ address: vault, abi, functionName: "nonce" }),
      pub.readContract({ address: vault, abi, functionName: "ruleNonce" }),
    ]);
    console.log(`vault     ${vault}  ${formatEther(bal)} QOR`);
    console.log(`guardian  ${guardian}`);
    console.log(`nonce     ${n} withdrawals so far, ruleNonce ${rn} rule changes so far`);
    for (const id of [1, 2, 3]) {
      const [allowed, perTx, daily] = await pub.readContract({ address: vault, abi, functionName: "categories", args: [id] });
      const spent = await pub.readContract({ address: vault, abi, functionName: "spentPerDay", args: [id, BigInt(Math.floor(Date.now() / 86400000))] });
      console.log(`  ${CATEGORY_NAMES[id]}: ${allowed ? "allowed" : "blocked"}, per tx ${formatEther(perTx)} QOR, per day ${formatEther(daily)} QOR, spent today ${formatEther(spent)} QOR`);
    }
  },
  async "set-category"(name, perTxQor, dailyQor, allowedStr) {
    const g = await requireRegisteredGuardian();
    const id = categoryId(name);
    const perTx = parseEther(perTxQor);
    const daily = parseEther(dailyQor);
    const allowed = allowedStr !== "0";
    const rn = await pub.readContract({ address: vault, abi, functionName: "ruleNonce" });
    const message = await pub.readContract({ address: vault, abi, functionName: "ruleMessage", args: [id, perTx, daily, allowed, rn] });
    const signature = pqcSign(g.pqc.secretKey, Uint8Array.from(Buffer.from(message.slice(2), "hex")));
    console.log(`guardian signs rule change #${rn}: ${CATEGORY_NAMES[id]} per tx ${perTxQor} QOR, per day ${dailyQor} QOR, ${allowed ? "allowed" : "blocked"}`);
    console.log(`  message ${message.length / 2 - 1} bytes, ML-DSA-87 signature ${signature.length} bytes`);
    const wallet = createWalletClient({ account: sender(), chain: diana, transport: http() });
    try {
      const hash = await wallet.writeContract({ address: vault, abi, functionName: "setCategory", args: [id, perTx, daily, allowed, toHex(signature)], gas: 1_000_000n });
      const r = await pub.waitForTransactionReceipt({ hash });
      console.log(`  ${r.status === "success" ? "RULE SET" : "REVERTED"}  tx ${hash}  gas ${r.gasUsed}`);
      console.log(`  https://explore.qore.network/tx/${hash}`);
    } catch (e) {
      console.log(`  REFUSED: ${why(e)}`);
      process.exitCode = 1;
    }
  },
  async withdraw(to, qor, name) {
    const g = await requireRegisteredGuardian();
    const id = categoryId(name);
    const amount = parseEther(qor);
    const n = await pub.readContract({ address: vault, abi, functionName: "nonce" });
    const message = await pub.readContract({ address: vault, abi, functionName: "withdrawalMessage", args: [to as Hex, amount, id, n] });
    const signature = pqcSign(g.pqc.secretKey, Uint8Array.from(Buffer.from(message.slice(2), "hex")));
    console.log(`guardian signs withdrawal #${n}: ${qor} QOR (${CATEGORY_NAMES[id]}) to ${to}`);
    console.log(`  message ${message.length / 2 - 1} bytes, ML-DSA-87 signature ${signature.length} bytes`);
    const wallet = createWalletClient({ account: sender(), chain: diana, transport: http() });
    try {
      const hash = await wallet.writeContract({ address: vault, abi, functionName: "withdraw", args: [to as Hex, amount, id, toHex(signature)], gas: 1_000_000n });
      const r = await pub.waitForTransactionReceipt({ hash });
      console.log(`  ${r.status === "success" ? "WITHDRAWN" : "REVERTED"}  tx ${hash}  gas ${r.gasUsed}`);
      console.log(`  https://explore.qore.network/tx/${hash}`);
    } catch (e) {
      console.log(`  REFUSED: ${why(e)}`);
      if (/window|authori[sz]|invalid parameters/i.test(why(e))) console.log("  (no live EVM window: check with pnpm window status, open a new one with pnpm window:scoped, wait ~10 s)");
      process.exitCode = 1;
    }
  },
  async attack(to, qor, name) {
    // The attacker stole the secp256k1 key, so they can send transactions, but
    // they do not have the guardian's ML-DSA-87 key: they sign with a key of
    // their own. The vault must refuse.
    const id = categoryId(name);
    const amount = parseEther(qor);
    const n = await pub.readContract({ address: vault, abi, functionName: "nonce" });
    const message = await pub.readContract({ address: vault, abi, functionName: "withdrawalMessage", args: [to as Hex, amount, id, n] });
    const forged = pqcSign(generatePqcKeypair().secretKey, Uint8Array.from(Buffer.from(message.slice(2), "hex")));
    console.log(`attacker tries withdrawal #${n}: ${qor} QOR (${CATEGORY_NAMES[id]}) to ${to}, with a forged ML-DSA-87 signature`);
    try {
      await pub.simulateContract({ account: sender(), address: vault, abi, functionName: "withdraw", args: [to as Hex, amount, id, toHex(forged)], gas: 1_000_000n });
      console.log("  unexpected: the simulation passed");
      process.exitCode = 1;
    } catch (e) {
      console.log(`  BLOCKED by the vault: ${why(e)}`);
    }
  },
};

const [cmd = "status", ...args] = process.argv.slice(2);
const run = commands[cmd];
if (!run) { console.error(`Use: status | set-category <name|id> <perTxQOR> <dailyQOR> <0|1> | withdraw <to> <QOR> <name|id> | attack <to> <QOR> <name|id>`); process.exit(1); }
run(...args).catch((e) => { console.error(why(e)); process.exitCode = 1; });
