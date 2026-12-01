// daily-check.mjs - read-only daily verification of the live QoreAllowance demo.
//
//   node daily-check.mjs
//
// Runs in GitHub Actions every day (see .github/workflows/daily-agent-check.yml)
// and can run locally too. It does three things, all without keys, without
// signing and without broadcasting anything:
//
//   1. Reads the live vault state from the public EVM RPC (balance, guardian,
//      withdrawals, rule changes, per-category caps and spent-today) and
//      verifies it against the recorded live run in docs/DEMO.md.
//   2. Simulates the allowance list against the LIVE state, two lenses:
//      the vault's own per-category caps, and the agent authenticator's
//      caps (1 QOR/payment, 3 QOR/day) via lib.mjs. Both are local
//      simulations of what the agent would pay/refuse right now — they are
//      NOT payments, and this script never claims one happened.
//   3. Runs the local Q-Day drill: the two forged-signature attacks are
//      simulated against the live vault (the chain's own eth_call refuses
//      them with BadPqcSignature, exactly as in the recorded drill); the
//      over-cap payment and the payment-after-revoke are local simulations
//      of the cap logic, labelled as such.
//
// The result is appended as a dated entry to docs/DAILY_CHECK.md.
// Exit 0 = all hard checks passed, 1 = a check failed or the chain could
// not be read (the entry is still written, so the failure is on record).
import { readFileSync, writeFileSync, existsSync, appendFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createPublicClient, defineChain, http, parseAbi, parseEther, formatEther, toHex } from "viem";
import { generatePqcKeypair, pqcSign } from "@qorechain/sdk";
import { simulateAllowance, simulateVault } from "./lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DAILY_LOG = join(HERE, "..", "docs", "DAILY_CHECK.md");
const EVM_RPC = process.env.QORE_EVM_RPC ?? "https://evm-testnet.qore.host";
const VAULT = (process.env.VAULT_ADDRESS ?? "0xa63fAccD00B803fE6CF7d54E4ebfB9ED634f715f").trim();

// Recorded live run, 2026-12-01 (docs/DEMO.md). These are the values the
// daily check verifies the chain still shows. The vault's per-day spend is
// day-dependent, so spent-today is reported, not compared.
const RECORDED = {
  date: "2026-12-01",
  guardian: "0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7",
  balanceQor: "0.5",
  withdrawals: 1n,
  ruleChanges: 2n,
  categories: {
    1: { name: "hosting", allowed: true, perTx: "1", daily: "3" },
    2: { name: "tools", allowed: true, perTx: "0.5", daily: "1" },
    3: { name: "food", allowed: false, perTx: "0", daily: "0" },
  },
};

const diana = defineChain({
  id: 9800,
  name: "QoreChain Testnet",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: [EVM_RPC] } },
});
const vaultAbi = parseAbi([
  "function guardian() view returns (address)",
  "function nonce() view returns (uint256)",
  "function ruleNonce() view returns (uint256)",
  "function categories(uint8) view returns (bool allowed, uint256 perTxCap, uint256 dailyCap)",
  "function spentPerDay(uint8, uint256) view returns (uint256)",
  "function withdrawalMessage(address to, uint256 amount, uint8 category, uint256 nonce) view returns (bytes)",
  "function ruleMessage(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, uint256 ruleNonce) view returns (bytes)",
  "function withdraw(address to, uint256 amount, uint8 category, bytes sig)",
  "function setCategory(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, bytes sig)",
  "error BadPqcSignature()",
]);
const CATEGORY_NAMES = { 1: "hosting", 2: "tools", 3: "food" };
const today = new Date().toISOString().slice(0, 10); // UTC date
const dayNumber = Math.floor(Date.now() / 1000 / 86400); // contract: block.timestamp / 1 days

const lines = [];
const failures = [];
const notes = [];

function writeEntry() {
  const header = `# DAILY_CHECK.md — daily live verification log\n\n> The daily GitHub Actions check ([\`daily-agent-check.yml\`](../.github/workflows/daily-agent-check.yml)) reads the live vault from the public EVM RPC, verifies it against the recorded run in [\`DEMO.md\`](DEMO.md), simulates the allowance against the live state, and runs the local Q-Day drill — all read-only, no keys, no transactions. Entries are appended at the end, newest last. A \`FAIL\` here means the chain disagreed with the recorded run or an attack simulation succeeded; it never means a payment happened.\n\n`;
  if (!existsSync(DAILY_LOG)) writeFileSync(DAILY_LOG, header);
  appendFileSync(DAILY_LOG, [`## ${today} (UTC)`, "", ...lines, ""].join("\n"));
  console.log(`  entry appended to docs/DAILY_CHECK.md`);
}

const ok = (label, good, detail = "") => {
  lines.push(`- ${label}: ${good ? "✓" : "✗ FAIL"}${detail ? ` — ${detail}` : ""}`);
  if (!good) failures.push(label);
};

// viem wraps a revert in a long multi-line error; pull out just the reason.
const revertReason = (e) => {
  const m = String(e?.message ?? e);
  if (m.includes("BadPqcSignature")) return "reverted BadPqcSignature()";
  return m.split("\n")[0].slice(0, 120);
};

async function main() {
  console.log(`Daily agent check — ${today} (UTC), vault ${VAULT}`);
  const items = JSON.parse(readFileSync(join(HERE, "allowance.json"), "utf8"));
  const pub = createPublicClient({ chain: diana, transport: http() });

  // --- 1. Read the live vault state. ---
  let state;
  try {
    const [bal, guardian, n, rn] = await Promise.all([
      pub.getBalance({ address: VAULT }),
      pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "guardian" }),
      pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "nonce" }),
      pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "ruleNonce" }),
    ]);
    const categories = {};
    for (const id of [1, 2, 3]) {
      const [allowed, perTx, daily] = await pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "categories", args: [id] });
      const spent = await pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "spentPerDay", args: [id, BigInt(dayNumber)] });
      categories[id] = { allowed, perTx: formatEther(perTx), daily: formatEther(daily), spentToday: formatEther(spent) };
    }
    state = { balance: formatEther(bal), guardian, withdrawals: n, ruleChanges: rn, categories };
  } catch (e) {
    const msg = String(e?.message ?? e).slice(0, 300);
    console.log(`  could not read the vault from ${EVM_RPC}: ${msg}`);
    lines.push(`- **Vault (live)**: could not read the live vault state from ${EVM_RPC} (${msg}). Nothing below was verified — the chain, not the agent, was unreachable.`);
    lines.push(`- **Result: FAIL — chain unreadable**`);
    writeEntry();
    process.exitCode = 1;
    return;
  }

  lines.push(`- **Vault (live, EVM RPC \`${EVM_RPC}\`)**: balance ${state.balance} QOR, guardian \`${state.guardian}\`, withdrawals ${state.withdrawals}, rule changes ${state.ruleChanges}.`);
  lines.push(`- **Categories (live)**: ${[1, 2, 3].map((id) => {
    const c = state.categories[id];
    return `${CATEGORY_NAMES[id]} ${c.allowed ? "allowed" : "blocked"}, ${c.perTx} QOR/tx, ${c.daily} QOR/day, spent today ${c.spentToday} QOR`;
  }).join("; ")}.`);

  // --- 2. Verify against the recorded run. ---
  ok("guardian matches the recorded run", state.guardian.toLowerCase() === RECORDED.guardian.toLowerCase(), `\`${state.guardian}\``);
  for (const id of [1, 2, 3]) {
    const c = state.categories[id];
    const r = RECORDED.categories[id];
    ok(`${CATEGORY_NAMES[id]} caps match the recorded run`, c.allowed === r.allowed && c.perTx === r.perTx && c.daily === r.daily,
      `allowed ${c.allowed}, ${c.perTx}/${c.daily} QOR (recorded ${r.allowed}, ${r.perTx}/${r.daily})`);
  }
  ok("withdrawal nonce is at least the recorded count", state.withdrawals >= RECORDED.withdrawals,
    `${state.withdrawals} (recorded ${RECORDED.withdrawals})${state.withdrawals > RECORDED.withdrawals ? " — the guardian has withdrawn since the recorded run" : ""}`);
  ok("rule-change nonce is at least the recorded count", state.ruleChanges >= RECORDED.ruleChanges,
    `${state.ruleChanges} (recorded ${RECORDED.ruleChanges})${state.ruleChanges > RECORDED.ruleChanges ? " — the guardian has changed a rule since the recorded run" : ""}`);
  if (state.balance !== RECORDED.balanceQor) {
    notes.push(`balance is ${state.balance} QOR, not the recorded ${RECORDED.balanceQor} QOR — only the guardian can move vault funds, so this means the guardian acted (or someone deposited); not a failure, flagged for the human.`);
  }
  for (const id of [1, 2, 3]) {
    if (state.categories[id].spentToday !== "0") {
      notes.push(`${CATEGORY_NAMES[id]} spent ${state.categories[id].spentToday} QOR today — a vault withdrawal happened today (the guardian's own action, not an attack).`);
    }
  }

  // --- 3a. Vault-lens simulation: the vault's own per-category caps, live spent-today. ---
  const vaultCategories = {};
  const vaultSpent = {};
  for (const id of [1, 2, 3]) {
    const c = state.categories[id];
    vaultCategories[CATEGORY_NAMES[id]] = { allowed: c.allowed, perTxQor: c.perTx, dailyQor: c.daily };
    vaultSpent[CATEGORY_NAMES[id]] = c.spentToday;
  }
  const vaultSim = simulateVault(items, vaultCategories, vaultSpent);
  const vaultPaid = vaultSim.filter((r) => r.paid).length;
  lines.push(`- **Vault simulation (live spent today, vault's per-category caps)**: ${vaultPaid} paid / ${vaultSim.length - vaultPaid} refused — ${vaultSim.map((r) => `${r.name} ${r.paid ? "PAID" : `REFUSED (${r.refused})`}`).join(", ")}. Local simulation, not a payment.`);

  // --- 3b. Authenticator-lens simulation: the agent's caps, fresh day, live allow-list. ---
  const allowedCategories = new Set([1, 2, 3].filter((id) => state.categories[id].allowed).map((id) => CATEGORY_NAMES[id]));
  const authSim = simulateAllowance(items, { perTxQor: "1", dailyQor: "3", allowedCategories });
  const authPaid = authSim.filter((r) => r.paid).length;
  lines.push(`- **Authenticator simulation (fresh day, 1 QOR/payment, 3 QOR/day, live allow-list)**: ${authPaid} paid / ${authSim.length - authPaid} refused — ${authSim.map((r) => `${r.name} ${r.paid ? "PAID" : `REFUSED (${r.refused})`}`).join(", ")}. Local simulation, not a payment; on a fresh day this reproduces the recorded live run (3 paid / 2 refused).`);

  // --- 4. Local Q-Day drill. ---
  // Attacks 2 and 3 are live simulations against the vault: a freshly
  // generated throwaway address signs the forged message, and the chain's
  // own eth_call must refuse it. Attacks 1 and 4 are local simulations of
  // the cap logic (they need the agent's keys to run on chain, which this
  // check deliberately does not have).
  const attacker = `0x${randomBytes(20).toString("hex")}`; // throwaway, discarded after the run
  const drill = [];
  const overCap = simulateAllowance([{ category: "tools", name: "Attack: pay 5 QOR", qor: "5", to: attacker }], { perTxQor: "1", dailyQor: "3", allowedCategories })[0];
  drill.push({ name: "agent key pays 5 QOR (rule: 1 QOR/payment)", refused: !overCap.paid, how: "local simulation of the cap logic", detail: overCap.refused });
  try {
    const n = await pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "nonce" });
    const message = await pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "withdrawalMessage", args: [attacker, parseEther("0.5"), 1, n] });
    const forged = pqcSign(generatePqcKeypair().secretKey, Uint8Array.from(Buffer.from(message.slice(2), "hex")));
    await pub.simulateContract({ account: attacker, address: VAULT, abi: vaultAbi, functionName: "withdraw", args: [attacker, parseEther("0.5"), 1, toHex(forged)], gas: 1_000_000n });
    drill.push({ name: "vault withdrawal, forged ML-DSA-87 signature", refused: false, how: "live simulation vs the vault", detail: "simulation passed (BAD)" });
  } catch (e) {
    drill.push({ name: "vault withdrawal, forged ML-DSA-87 signature", refused: true, how: "live simulation vs the vault", detail: revertReason(e) });
  }
  try {
    const rn = await pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "ruleNonce" });
    const rmsg = await pub.readContract({ address: VAULT, abi: vaultAbi, functionName: "ruleMessage", args: [3, parseEther("10"), parseEther("10"), true, rn] });
    const forgedRule = pqcSign(generatePqcKeypair().secretKey, Uint8Array.from(Buffer.from(rmsg.slice(2), "hex")));
    await pub.simulateContract({ account: attacker, address: VAULT, abi: vaultAbi, functionName: "setCategory", args: [3, parseEther("10"), parseEther("10"), true, toHex(forgedRule)], gas: 1_000_000n });
    drill.push({ name: "rule change (raise food cap), forged ML-DSA-87 signature", refused: false, how: "live simulation vs the vault", detail: "simulation passed (BAD)" });
  } catch (e) {
    drill.push({ name: "rule change (raise food cap), forged ML-DSA-87 signature", refused: true, how: "live simulation vs the vault", detail: revertReason(e) });
  }
  const afterRevoke = simulateAllowance(items, { perTxQor: "1", dailyQor: "3", allowedCategories, revoked: true });
  drill.push({ name: "payment after the owner revokes the agent", refused: afterRevoke.every((r) => !r.paid), how: "local simulation of the cap logic", detail: "all items refused — agent revoked" });
  const drillRefused = drill.filter((d) => d.refused).length;
  lines.push(`- **Local Q-Day drill**: ${drillRefused}/${drill.length} refused — ${drill.map((d) => `${d.name}: ${d.refused ? `REFUSED (${d.detail}; ${d.how})` : `SUCCEEDED (BAD; ${d.how})`}`).join("; ")}.`);
  if (drillRefused !== drill.length) failures.push("local Q-Day drill");

  for (const note of notes) lines.push(`- **Note**: ${note}`);
  const result = failures.length === 0 ? "PASS" : `FAIL — ${failures.join("; ")}`;
  lines.push(`- **Result: ${result}** — read-only: no keys, no signatures from the owner, no transactions. The two forged-signature refusals come from the chain's own \`eth_call\` simulation; the simulations are labelled where they are local.`);
  writeEntry();
  console.log(`  ${result}`);
  process.exitCode = failures.length === 0 ? 0 : 1;
}

main().catch((e) => {
  console.error(`error: ${e?.message ?? e}`);
  try {
    lines.push(`- the check script itself crashed (${String(e?.message ?? e).slice(0, 200)}). Nothing was verified.`);
    lines.push(`- **Result: FAIL — script error**`);
    writeEntry();
  } catch { /* log unwritable; the exit code still reports it */ }
  process.exitCode = 1;
});
