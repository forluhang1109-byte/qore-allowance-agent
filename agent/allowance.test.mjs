// allowance.test.mjs - unit tests for the agent's pure logic (lib.mjs) and
// for allowance.json. No keys, no network, no account needed:
//   node --test allowance.test.mjs
// The chain is the authority at runtime; these tests pin the rules the
// agent assumes (amount parsing, cap decisions) and reproduce the recorded
// live run (docs/DEMO.md: 3 paid / 2 refused) from the same inputs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toUqor, fmt, simulateAllowance, simulateVault } from "./lib.mjs";

const allowance = JSON.parse(readFileSync(new URL("./allowance.json", import.meta.url), "utf8"));

// Live vault caps, 2026-12-01 (docs/DEMO.md): hosting 1/3, tools 0.5/1, food blocked.
const LIVE_VAULT_CAPS = {
  hosting: { allowed: true, perTxQor: "1", dailyQor: "3" },
  tools: { allowed: true, perTxQor: "0.5", dailyQor: "1" },
  food: { allowed: false, perTxQor: "0", dailyQor: "0" },
};

test("toUqor converts whole and decimal QOR to uqor", () => {
  assert.equal(toUqor("0"), "0");
  assert.equal(toUqor("1"), "1000000");
  assert.equal(toUqor("0.5"), "500000");
  assert.equal(toUqor("0.1"), "100000");
  assert.equal(toUqor("0.000001"), "1");
  assert.equal(toUqor("3.25"), "3250000");
  assert.equal(toUqor("8.2"), "8200000");
  assert.equal(toUqor(1), "1000000");
});

test("toUqor rejects anything that is not a plain non-negative decimal", () => {
  // The drill's original bug was BigInt("0.1") throwing on a decimal; the
  // fix parses decimals, but exponents, signs and >6 places must still fail.
  for (const bad of ["1.1234567", "abc", "-1", "", "1.", ".5", "1e3", "0x10", " 1", "1 "]) {
    assert.throws(() => toUqor(bad), Error, bad);
  }
});

test("fmt renders uqor as QOR", () => {
  assert.equal(fmt("0"), "0 QOR");
  assert.equal(fmt("1500000"), "1.5 QOR");
  assert.equal(fmt("1000000"), "1 QOR");
});

test("allowance.json is a valid 5-item list with the documented shape", () => {
  assert.equal(allowance.length, 5);
  const names = new Set();
  for (const item of allowance) {
    assert.equal(typeof item.name, "string");
    assert.ok(item.name.length > 0);
    assert.ok(!names.has(item.name), `duplicate name: ${item.name}`);
    names.add(item.name);
    assert.ok(["hosting", "tools", "food"].includes(item.category), item.category);
    assert.equal(typeof item.qor, "string");
    assert.doesNotThrow(() => toUqor(item.qor));
    assert.match(item.to, /^qor1[0-9a-z]+$/);
  }
  const total = allowance.reduce((sum, item) => sum + BigInt(toUqor(item.qor)), 0n);
  assert.equal(total, 8200000n, "the allowance totals 8.2 QOR");
});

test("simulateAllowance reproduces the recorded live run: 3 paid, 2 refused", () => {
  // Live run 2026-12-01, link 1 QOR/payment, 3 QOR/day (docs/DEMO.md).
  const out = simulateAllowance(allowance, { perTxQor: "1", dailyQor: "3" });
  const byName = Object.fromEntries(out.map((r) => [r.name, r]));
  assert.equal(byName["Server hosting"].paid, true);
  assert.equal(byName["Domain renewal"].paid, true);
  assert.equal(byName["Design tool subscription"].paid, false);
  assert.match(byName["Design tool subscription"].refused, /per-payment limit 1 QOR exceeded/);
  assert.equal(byName["API credits"].paid, true);
  assert.equal(byName["Team lunch"].paid, false);
  assert.match(byName["Team lunch"].refused, /daily limit 3 QOR exceeded/);
  assert.equal(out.filter((r) => r.paid).length, 3);
  assert.equal(out.filter((r) => !r.paid).length, 2);
});

test("cap boundaries: exactly at a cap pays, one uqor over refuses", () => {
  const atPerTx = simulateAllowance([{ name: "x", category: "tools", qor: "1", to: "qor1x" }], { perTxQor: "1", dailyQor: "3" });
  assert.equal(atPerTx[0].paid, true);
  const atDaily = simulateAllowance(
    [
      { name: "a", category: "tools", qor: "1", to: "qor1a" },
      { name: "b", category: "tools", qor: "1", to: "qor1b" },
      { name: "c", category: "tools", qor: "1", to: "qor1c" },
    ],
    { perTxQor: "1", dailyQor: "3" },
  );
  assert.deepEqual(atDaily.map((r) => r.paid), [true, true, true]);
  const oneOver = simulateAllowance(
    [
      { name: "a", category: "tools", qor: "1", to: "qor1a" },
      { name: "b", category: "tools", qor: "1", to: "qor1b" },
      { name: "c", category: "tools", qor: "1", to: "qor1c" },
      { name: "d", category: "tools", qor: "0.000001", to: "qor1d" },
    ],
    { perTxQor: "1", dailyQor: "3" },
  );
  assert.deepEqual(oneOver.map((r) => r.paid), [true, true, true, false]);
});

test("a refused item does not consume daily budget", () => {
  const out = simulateAllowance(
    [
      { name: "big", category: "tools", qor: "5", to: "qor1big" },
      { name: "small", category: "tools", qor: "1", to: "qor1small" },
    ],
    { perTxQor: "1", dailyQor: "3" },
  );
  assert.equal(out[0].paid, false);
  assert.equal(out[1].paid, true);
});

test("a disallowed category is refused (vault rule: food stays blocked)", () => {
  const out = simulateAllowance(allowance, {
    perTxQor: "1",
    dailyQor: "3",
    allowedCategories: new Set(["hosting", "tools"]),
  });
  const lunch = out.find((r) => r.name === "Team lunch");
  assert.equal(lunch.paid, false);
  assert.match(lunch.refused, /category food not allowed/);
});

test("drill attack 1: an over-cap payment through the agent key is refused", () => {
  const out = simulateAllowance([{ name: "attack", category: "tools", qor: "5", to: "qor1victim" }], {
    perTxQor: "1",
    dailyQor: "3",
  });
  assert.equal(out[0].paid, false);
  assert.match(out[0].refused, /per-payment limit/);
});

test("drill attack 4: after revoke, every payment is refused", () => {
  const out = simulateAllowance(allowance, { perTxQor: "1", dailyQor: "3", revoked: true });
  assert.equal(out.filter((r) => r.paid).length, 0);
  assert.ok(out.every((r) => r.refused === "agent revoked"));
});

test("simulateVault reproduces the vault lens of the live run: 2 paid, 3 refused", () => {
  // Live vault state 2026-12-01 after the guardian's 0.5 QOR hosting
  // withdrawal (docs/DEMO.md). The vault's own caps are stricter than the
  // authenticator's for tools (0.5 QOR/tx), so API credits is refused here
  // even though the authenticator paid it.
  const out = simulateVault(allowance, LIVE_VAULT_CAPS, { hosting: "0.5", tools: "0", food: "0" });
  const byName = Object.fromEntries(out.map((r) => [r.name, r]));
  assert.equal(byName["Server hosting"].paid, true);
  assert.equal(byName["Domain renewal"].paid, true);
  assert.equal(byName["Design tool subscription"].paid, false);
  assert.match(byName["Design tool subscription"].refused, /per-tx 0\.5 QOR exceeded/);
  assert.equal(byName["API credits"].paid, false);
  assert.match(byName["API credits"].refused, /per-tx 0\.5 QOR exceeded/);
  assert.equal(byName["Team lunch"].paid, false);
  assert.match(byName["Team lunch"].refused, /food blocked/);
  assert.equal(out.filter((r) => r.paid).length, 2);
});

test("simulateVault: a refused item does not consume its category's daily budget", () => {
  const out = simulateVault(
    [
      { name: "big", category: "tools", qor: "5", to: "qor1big" },
      { name: "small", category: "tools", qor: "0.5", to: "qor1small" },
    ],
    LIVE_VAULT_CAPS,
    { hosting: "0", tools: "0", food: "0" },
  );
  assert.equal(out[0].paid, false);
  assert.equal(out[1].paid, true);
});

test("simulateVault: prior spend counts toward the daily cap", () => {
  // Hosting already spent 2.5 QOR today; a 0.8 QOR item fits the per-tx
  // cap but would breach the 3 QOR daily cap.
  const out = simulateVault(
    [{ name: "hosting", category: "hosting", qor: "0.8", to: "qor1h" }],
    LIVE_VAULT_CAPS,
    { hosting: "2.5", tools: "0", food: "0" },
  );
  assert.equal(out[0].paid, false);
  assert.match(out[0].refused, /daily 3 QOR exceeded/);
});

test("simulateVault: an unknown category is refused, not crashed on", () => {
  const out = simulateVault(
    [{ name: "mystery", category: "travel", qor: "0.1", to: "qor1m" }],
    LIVE_VAULT_CAPS,
    {},
  );
  assert.equal(out[0].paid, false);
  assert.match(out[0].refused, /unknown category travel/);
});
