import { useEffect, useMemo, useState } from "react";

import { createClient, type QoreChainClient } from "@qorechain/sdk";
import { createPublicClient, defineChain, http, parseAbi, formatEther, type Hex } from "viem";
import { DAILY_CHECK } from "./dailyCheck.generated";

// Endpoints come from Vite env vars (VITE_-prefixed). The EVM RPC sends
// `access-control-allow-origin: *`, so the vault panel reads live from any
// browser; the REST balance lookup goes through the /lcd dev proxy.
const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "/lcd";
const EVM_RPC_URL =
  import.meta.env.VITE_QORE_EVM_RPC_URL ?? "https://evm-testnet.qore.host";
const VAULT_ADDRESS = (import.meta.env.VITE_VAULT_ADDRESS as string | undefined) ?? "";
const EXPLORER_TX = "https://explore.qore.network/tx/";

const diana = defineChain({
  id: 9800,
  name: "QoreChain Testnet",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: [EVM_RPC_URL] } },
});
const vaultAbi = parseAbi([
  "function guardian() view returns (address)",
  "function nonce() view returns (uint256)",
  "function ruleNonce() view returns (uint256)",
  "function categories(uint8) view returns (bool allowed, uint256 perTxCap, uint256 dailyCap)",
  "function spentPerDay(uint8, uint256) view returns (uint256)",
]);
const CATEGORY_NAMES: Record<number, string> = { 1: "hosting", 2: "tools", 3: "food" };

// --- Recorded live run, 2026-12-01 (docs/DEMO.md). Nothing here is
// invented: every hash below is a real testnet transaction. The live vault
// panel above reads the chain now; this section is the run's transcript.
const RECORDED_RUN = {
  date: "2026-12-01",
  link: "1 QOR per payment, 3 QOR per day, 24 h expiry",
  linkTx: "F2FD2D1FD442CA7FB67970D6FC5E1338816D08EFEEB70CF99F70BF0BECBE2050",
  items: [
    { name: "Server hosting", category: "hosting", qor: "0.8", paid: true, note: "hybrid ML-DSA-87: verified", tx: "13570C114D92BC18BFE64CC0BF2E9F503D5A8562E3FBB193C13FED09DEB971A5" },
    { name: "Domain renewal", category: "tools", qor: "0.5", paid: true, note: "hybrid ML-DSA-87: verified", tx: "319DDC96239DAB36CA16DB50262C00D65229C64A1576E412AFB5676952CAFC8F" },
    { name: "Design tool subscription", category: "tools", qor: "5", paid: false, note: "per-tx limit 1 QOR exceeded", tx: "26DA299E9EE59F47487E3885EDDF33DC21EE00B3785B48D40F07EC06C71C3B0B" },
    { name: "API credits", category: "tools", qor: "1", paid: true, note: "hybrid ML-DSA-87: verified", tx: "E8D624D2D036B756E093DCDFAE9371CD12540A1200094AE2D17825BBEA507C28" },
    { name: "Team lunch", category: "food", qor: "0.9", paid: false, note: "daily limit 3 QOR exceeded (2.3 spent, 0.7 left)", tx: "9778B51C84A11602BCE37DFB91BE437EA95F138600A79F2B55817901A6DEBE56" },
  ],
  vault: {
    deployTx: "0x6bbd7b823770fe3d0e2e924aa982797a774f3ed704eb0bd94c3f646871783fa1",
    windowTx: "C61FB13A0EDA0D35A0D6D7BBBA281157EB55C124B613D66CF67C8F81B4CAE7D0",
    hostingRuleTx: "0x17e0158377a256dfe98a8af9896715eae9a6c28ea1236037368cfc0aeffbc0db",
    toolsRuleTx: "0x294c64730d78023face468e765192d297a9c02d93afbae89d7ce7d307b31e756",
    withdrawTx: "0xfc3bc6c9cf8ffb4521ca3ef92bfff203aa453e50bc9d015de51c7ba3159c4bfd",
    withdrawBlock: 11062556,
    balanceAfter: "0.5",
    withdrawalsAfter: 1,
    ruleChangesAfter: 2,
  },
  drill: [
    { attack: "Agent key pays 5 QOR (rule: 1 QOR/payment)", result: "REFUSED — per-tx limit exceeded", tx: "07952D01934C2EAF4913B472EBADF0D9D269186E4A21B4DB3E13F056ABFE9165" },
    { attack: "Vault withdrawal with a forged ML-DSA-87 signature", result: "REFUSED — reverted BadPqcSignature()", tx: null },
    { attack: "Rule change (raise food cap) with a forged signature", result: "REFUSED — reverted BadPqcSignature()", tx: null },
    { attack: "Owner revokes the agent, then the agent key pays 0.1 QOR", result: "REFUSED — authenticator revoked", tx: "B3F32971A8E12EDFFCE556D57673B1F8704FE4D121F81ED7EADDC12C24DB325F" },
  ],
};

// The vault state as recorded at the end of the live run, shown only if the
// live read fails (e.g. the RPC is unreachable) — labelled as recorded.
const RECORDED_VAULT = {
  balance: "0.5",
  guardian: "0x2cb97b2Ada2aDcCA19422902310ac2BA4Ba3CfD7",
  nonce: "1",
  ruleNonce: "2",
  categories: [
    { id: 1, name: "hosting", allowed: true, perTx: "1", daily: "3", spentToday: "0.5" },
    { id: 2, name: "tools", allowed: true, perTx: "0.5", daily: "1", spentToday: "0" },
    { id: 3, name: "food", allowed: false, perTx: "0", daily: "0", spentToday: "0" },
  ],
};

interface Balance {
  denom: string;
  amount: string;
}

interface VaultState {
  balance: string;
  guardian: string;
  nonce: string;
  ruleNonce: string;
  categories: { id: number; name: string; allowed: boolean; perTx: string; daily: string; spentToday: string }[];
  live: boolean;
}

function shortHash(hash: string): string {
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}

function TxLink({ hash }: { hash: string }): JSX.Element {
  return (
    <a href={`${EXPLORER_TX}${hash}`} target="_blank" rel="noreferrer">
      <code>{shortHash(hash)}</code>
    </a>
  );
}

function Pill({ paid }: { paid: boolean }): JSX.Element {
  return (
    <span
      style={{
        background: paid ? "#d9ead3" : "#f4cccc",
        color: paid ? "#274e13" : "#7a1f1f",
        borderRadius: 10,
        padding: "0.1rem 0.55rem",
        fontSize: "0.8rem",
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {paid ? "PAID" : "REFUSED"}
    </span>
  );
}

export function App(): JSX.Element {
  // One client for the app's lifetime.
  const client: QoreChainClient = useMemo(
    () =>
      createClient({
        network: "testnet",
        endpoints: { rest: REST_URL, evmRpc: EVM_RPC_URL },
      }),
    [],
  );

  const [address, setAddress] = useState("");
  const [balances, setBalances] = useState<Balance[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [vault, setVault] = useState<VaultState | null>(null);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultLoading, setVaultLoading] = useState(false);

  async function loadVault(): Promise<void> {
    if (!/^0x[0-9a-fA-F]{40}$/.test(VAULT_ADDRESS)) {
      setVaultError("No vault address configured (VITE_VAULT_ADDRESS).");
      return;
    }
    setVaultLoading(true);
    setVaultError(null);
    try {
      const pub = createPublicClient({ chain: diana, transport: http() });
      const addr = VAULT_ADDRESS as Hex;
      const day = Math.floor(Date.now() / 1000 / 86400);
      const [bal, guardian, nonce, ruleNonce] = await Promise.all([
        pub.getBalance({ address: addr }),
        pub.readContract({ address: addr, abi: vaultAbi, functionName: "guardian" }),
        pub.readContract({ address: addr, abi: vaultAbi, functionName: "nonce" }),
        pub.readContract({ address: addr, abi: vaultAbi, functionName: "ruleNonce" }),
      ]);
      const categories = [];
      for (const id of [1, 2, 3]) {
        const [allowed, perTx, daily] = await pub.readContract({ address: addr, abi: vaultAbi, functionName: "categories", args: [id] });
        const spent = await pub.readContract({ address: addr, abi: vaultAbi, functionName: "spentPerDay", args: [id, BigInt(day)] });
        categories.push({ id, name: CATEGORY_NAMES[id], allowed, perTx: formatEther(perTx), daily: formatEther(daily), spentToday: formatEther(spent) });
      }
      setVault({ balance: formatEther(bal), guardian, nonce: nonce.toString(), ruleNonce: ruleNonce.toString(), categories, live: true });
    } catch (err) {
      setVaultError(err instanceof Error ? err.message : String(err));
      // Fall back to the recorded state so the dashboard still shows
      // something true, clearly labelled.
      setVault({ ...RECORDED_VAULT, live: false });
    } finally {
      setVaultLoading(false);
    }
  }

  // Read the live vault state as soon as the page loads.
  useEffect(() => {
    void loadVault();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadBalance(): Promise<void> {
    setError(null);
    setBalances(null);
    if (!address.trim()) {
      setError("Enter an address first.");
      return;
    }
    setLoading(true);
    try {
      const res = await client.rest.getAllBalances(address.trim());
      setBalances(res.balances as Balance[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  const paidCount = RECORDED_RUN.items.filter((i) => i.paid).length;

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 760,
        margin: "2rem auto",
        padding: "0 1rem",
        lineHeight: 1.5,
      }}
    >
      <h1>QoreAllowance</h1>
      <p style={{ color: "#555" }}>
        A post-quantum allowance agent on QoreChain. The reserve lives in the
        AllowanceVault and moves only with the guardian&apos;s ML-DSA-87
        signature; the agent&apos;s day-to-day spending is capped by an
        on-chain authenticator (send-only, 1 QOR per payment, 3 QOR per day,
        24-hour expiry). Network: <code>{client.network.name}</code> (
        <code>{client.network.chainId ?? "n/a"}</code>) &middot; vault{" "}
        <code>{VAULT_ADDRESS}</code>
      </p>

      <section style={{ marginTop: "1.5rem" }}>
        <h2>
          Allowance vault{" "}
          <span style={{ fontSize: "0.85rem", fontWeight: 400, color: "#555" }}>
            {vault ? (vault.live ? "· live from the chain" : "· recorded 2026-12-01 (live read failed)") : "· reading…"}
          </span>
        </h2>
        <button onClick={() => void loadVault()} disabled={vaultLoading}>
          {vaultLoading ? "Reading…" : "Refresh from chain"}
        </button>
        {vaultError && (
          <p style={{ color: "#b00020" }} role="alert">
            Live read failed: {vaultError} — showing the recorded state below.
          </p>
        )}
        {vault && (
          <div>
            <p style={{ fontSize: "1.25rem" }}>
              Balance: <strong>{vault.balance} QOR</strong>
            </p>
            <p>
              Guardian <code>{vault.guardian}</code> &middot; withdrawals{" "}
              {vault.nonce} &middot; rule changes {vault.ruleNonce}
            </p>
            <table style={{ borderCollapse: "collapse", width: "100%" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>Category</th>
                  <th style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>Status</th>
                  <th style={{ textAlign: "right", borderBottom: "1px solid #ccc" }}>Per payment</th>
                  <th style={{ textAlign: "right", borderBottom: "1px solid #ccc" }}>Per day</th>
                  <th style={{ textAlign: "right", borderBottom: "1px solid #ccc" }}>Spent today</th>
                </tr>
              </thead>
              <tbody>
                {vault.categories.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.allowed ? "allowed" : "blocked"}</td>
                    <td style={{ textAlign: "right" }}>{c.perTx} QOR</td>
                    <td style={{ textAlign: "right" }}>{c.daily} QOR</td>
                    <td style={{ textAlign: "right" }}>{c.spentToday} QOR</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Live demo, recorded {RECORDED_RUN.date}</h2>
        <p>
          The agent run, the vault attack and the Q-Day drill, as they happened
          on the diana testnet. Full transcript:{" "}
          <a
            href="https://github.com/forluhang1109-byte/qore-allowance-agent/blob/main/docs/DEMO.md"
            target="_blank"
            rel="noreferrer"
          >
            docs/DEMO.md
          </a>
          . Agent linked ({RECORDED_RUN.link}): <TxLink hash={RECORDED_RUN.linkTx} />
        </p>
        <h3>
          Agent run — {paidCount} paid, {RECORDED_RUN.items.length - paidCount} refused by the chain
        </h3>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>Item</th>
              <th style={{ textAlign: "right", borderBottom: "1px solid #ccc" }}>Amount</th>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>Result</th>
              <th style={{ textAlign: "left", borderBottom: "1px solid #ccc" }}>Tx</th>
            </tr>
          </thead>
          <tbody>
            {RECORDED_RUN.items.map((item) => (
              <tr key={item.name}>
                <td>
                  {item.name} <span style={{ color: "#777" }}>({item.category})</span>
                </td>
                <td style={{ textAlign: "right" }}>{item.qor} QOR</td>
                <td>
                  <Pill paid={item.paid} />{" "}
                  <span style={{ color: "#555", fontSize: "0.9rem" }}>{item.note}</span>
                </td>
                <td>
                  <TxLink hash={item.tx} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>Vault — attack blocked, guardian withdrawal paid</h3>
        <ul>
          <li>
            Deployed with 1 QOR: <TxLink hash={RECORDED_RUN.vault.deployTx} />
          </li>
          <li>
            Scoped EVM window opened first (600 blocks / 5 txs):{" "}
            <TxLink hash={RECORDED_RUN.vault.windowTx} />
          </li>
          <li>
            Caps set by the guardian&apos;s ML-DSA-87 signature — hosting 1/3 QOR:{" "}
            <TxLink hash={RECORDED_RUN.vault.hostingRuleTx} />; tools 0.5/1 QOR:{" "}
            <TxLink hash={RECORDED_RUN.vault.toolsRuleTx} />; food stays blocked.
          </li>
          <li>
            Attack with a forged ML-DSA-87 signature: <strong>BLOCKED</strong> by
            the vault (<code>BadPqcSignature</code>) — refused before spending.
          </li>
          <li>
            Guardian withdrawal, 0.5 QOR hosting: <strong>WITHDRAWN</strong>{" "}
            <TxLink hash={RECORDED_RUN.vault.withdrawTx} /> (block{" "}
            {RECORDED_RUN.vault.withdrawBlock}, status success).
          </li>
          <li>
            Vault after the run: {RECORDED_RUN.vault.balanceAfter} QOR,{" "}
            {RECORDED_RUN.vault.withdrawalsAfter} withdrawal,{" "}
            {RECORDED_RUN.vault.ruleChangesAfter} rule changes.
          </li>
        </ul>

        <h3>Q-Day drill — 4/4 attacks refused</h3>
        <p>
          The attacker already holds the classical keys. Every attack below
          must be refused by the chain — and was.
        </p>
        <ol>
          {RECORDED_RUN.drill.map((d) => (
            <li key={d.attack}>
              {d.attack}: <strong>{d.result}</strong>{" "}
              {d.tx && (
                <>
                  <TxLink hash={d.tx} />
                </>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Daily verification</h2>
        {DAILY_CHECK.date ? (
          <>
            <p>
              Latest daily check: <strong>{DAILY_CHECK.date}</strong> (UTC) —{" "}
              <strong
                style={{
                  color: DAILY_CHECK.result === "PASS" ? "#0d5c46" : "#b00020",
                }}
              >
                {DAILY_CHECK.result}
              </strong>
              . A GitHub Actions workflow re-reads the live vault every day,
              verifies it against the recorded run, simulates the allowance
              against the live state, and runs the local Q-Day drill — all
              read-only, no keys. This is the entry as of the last dashboard
              build; the full log is the authority:{" "}
              <a href="https://github.com/forluhang1109-byte/qore-allowance-agent/blob/main/docs/DAILY_CHECK.md">
                docs/DAILY_CHECK.md
              </a>
              .
            </p>
            <ul>
              {DAILY_CHECK.lines.map((line, i) => (
                <li key={i}>{line.replaceAll("**", "").replaceAll("`", "")}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>No daily check has run yet — see docs/DAILY_CHECK.md.</p>
        )}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Check an address</h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="qor1…"
            style={{ flex: 1, padding: "0.5rem" }}
            aria-label="QoreChain address"
          />
          <button onClick={() => void loadBalance()} disabled={loading}>
            Get balance
          </button>
        </div>
        {balances && (
          <ul>
            {balances.length === 0 && <li>(no balances)</li>}
            {balances.map((b) => (
              <li key={b.denom}>
                {b.amount} {b.denom}
              </li>
            ))}
          </ul>
        )}
      </section>

      {error && (
        <p style={{ color: "#b00020", marginTop: "1rem" }} role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
