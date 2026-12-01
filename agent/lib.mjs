// lib.mjs - pure, dependency-free helpers for the QoreAllowance agent.
// No keys, no network: everything here is unit-testable without an account.
// agent.mjs and drill.mjs both import from here, so the amount parsing and
// the cap-decision rules exist in exactly one place.

/// QOR (decimal string, up to 6 places) -> uqor (integer string).
/// Rejects anything that is not a plain non-negative decimal: no exponents,
/// no signs, no more than 6 fractional digits (1 uqor = 0.000001 QOR).
export function toUqor(qor) {
  if (!/^\d+(\.\d{1,6})?$/.test(String(qor))) throw new Error(`amount in QOR, e.g. 1 or 0.5 (got "${qor}")`);
  const [i, f = ""] = String(qor).split(".");
  return (BigInt(i) * 1000000n + BigInt((f + "000000").slice(0, 6))).toString();
}

export const fmt = (uqor) =>
  `${(Number(uqor) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 6 })} QOR`;

export const hex = (b) => Buffer.from(b).toString("hex");

/// The chain's spending rules, as pure logic: per-payment cap, daily cap,
/// allowed categories, and the revoked state. This mirrors what the
/// QoreChain authenticator enforces on chain (per-payment and daily caps,
/// uqor only) plus the vault's per-category allow-list, so the agent's
/// expected outcomes can be checked without an account — and so the live
/// run's 3-paid / 2-refused result is reproducible in a test.
///
/// Returns one entry per item, in order, each with `paid` and (when
/// refused) `refused` naming the rule that refused it. Refused items do not
/// consume any of the daily budget.
export function simulateAllowance(items, { perTxQor, dailyQor, allowedCategories = null, revoked = false } = {}) {
  const perTx = BigInt(toUqor(perTxQor));
  const daily = BigInt(toUqor(dailyQor));
  let spentToday = 0n;
  return items.map((item) => {
    const amount = BigInt(toUqor(item.qor));
    let refused = null;
    if (revoked) refused = "agent revoked";
    else if (allowedCategories && !allowedCategories.has(item.category)) refused = `category ${item.category} not allowed`;
    else if (amount > perTx) refused = `per-payment limit ${perTxQor} QOR exceeded`;
    else if (spentToday + amount > daily) refused = `daily limit ${dailyQor} QOR exceeded`;
    if (!refused) spentToday += amount;
    return { ...item, paid: !refused, refused };
  });
}
