import { useMemo, useState } from "react";

import { createClient, type QoreChainClient } from "@qorechain/sdk";
import { createPublicClient, defineChain, http, parseAbi, formatEther, type Hex } from "viem";

// Endpoints come from Vite env vars (VITE_-prefixed), with localhost defaults so
// the app runs out of the box against a local node. Override in `.env`.
const REST_URL = import.meta.env.VITE_QORE_REST_URL ?? "/lcd";
const EVM_RPC_URL =
  import.meta.env.VITE_QORE_EVM_RPC_URL ?? "http://localhost:8545";
const VAULT_ADDRESS = (import.meta.env.VITE_VAULT_ADDRESS as string | undefined) ?? "";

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
]);
const CATEGORY_NAMES: Record<number, string> = { 1: "hosting", 2: "tools", 3: "food" };

interface Balance {
  denom: string;
  amount: string;
}

interface VaultState {
  balance: string;
  guardian: string;
  nonce: string;
  ruleNonce: string;
  categories: { id: number; name: string; allowed: boolean; perTx: string; daily: string }[];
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
  const [tokenomics, setTokenomics] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [vaultAddr, setVaultAddr] = useState(VAULT_ADDRESS);
  const [vault, setVault] = useState<VaultState | null>(null);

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

  async function loadTokenomics(): Promise<void> {
    setError(null);
    setTokenomics(null);
    setLoading(true);
    try {
      const overview = await client.qor.getTokenomicsOverview();
      setTokenomics(JSON.stringify(overview, null, 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadVault(): Promise<void> {
    setError(null);
    setVault(null);
    if (!/^0x[0-9a-fA-F]{40}$/.test(vaultAddr.trim())) {
      setError("Enter a vault contract address (0x…).");
      return;
    }
    setLoading(true);
    try {
      const pub = createPublicClient({ chain: diana, transport: http() });
      const addr = vaultAddr.trim() as Hex;
      const [bal, guardian, nonce, ruleNonce] = await Promise.all([
        pub.getBalance({ address: addr }),
        pub.readContract({ address: addr, abi: vaultAbi, functionName: "guardian" }),
        pub.readContract({ address: addr, abi: vaultAbi, functionName: "nonce" }),
        pub.readContract({ address: addr, abi: vaultAbi, functionName: "ruleNonce" }),
      ]);
      const categories = [];
      for (const id of [1, 2, 3]) {
        const [allowed, perTx, daily] = await pub.readContract({ address: addr, abi: vaultAbi, functionName: "categories", args: [id] });
        categories.push({ id, name: CATEGORY_NAMES[id], allowed, perTx: formatEther(perTx), daily: formatEther(daily) });
      }
      setVault({ balance: formatEther(bal), guardian, nonce: nonce.toString(), ruleNonce: ruleNonce.toString(), categories });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 720,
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
        on-chain authenticator. Network: <code>{client.network.name}</code> (
        <code>{client.network.chainId ?? "n/a"}</code>) &middot; REST:{" "}
        <code>{REST_URL}</code>
      </p>

      <section style={{ marginTop: "1.5rem" }}>
        <h2>Allowance vault</h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            value={vaultAddr}
            onChange={(e) => setVaultAddr(e.target.value)}
            placeholder="0x… vault address"
            style={{ flex: 1, padding: "0.5rem" }}
            aria-label="AllowanceVault address"
          />
          <button onClick={loadVault} disabled={loading}>
            Read vault
          </button>
        </div>
        {vault && (
          <div>
            <p>
              Balance: <strong>{vault.balance} QOR</strong> &middot; guardian{" "}
              <code>{vault.guardian}</code> &middot; withdrawals{" "}
              {vault.nonce} &middot; rule changes {vault.ruleNonce}
            </p>
            <ul>
              {vault.categories.map((c) => (
                <li key={c.id}>
                  {c.name}: {c.allowed ? "allowed" : "blocked"}, per payment{" "}
                  {c.perTx} QOR, per day {c.daily} QOR
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2>Native balance</h2>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="qor1…"
            style={{ flex: 1, padding: "0.5rem" }}
            aria-label="QoreChain address"
          />
          <button onClick={loadBalance} disabled={loading}>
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

      <section style={{ marginTop: "1.5rem" }}>
        <h2>Tokenomics overview</h2>
        <button onClick={loadTokenomics} disabled={loading}>
          Read qor_getTokenomicsOverview
        </button>
        {tokenomics && (
          <pre
            style={{
              background: "#f5f5f5",
              padding: "1rem",
              overflowX: "auto",
              borderRadius: 6,
            }}
          >
            {tokenomics}
          </pre>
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
