import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#e879f9";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "question", type: "string" }, { name: "optionA", type: "string" }, { name: "optionB", type: "string" }, { name: "durationHours", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "stakeA", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "stakeB", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "resolve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "outcome", type: "uint8" }], outputs: [] },
  { name: "claim", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getBet", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "question", type: "string" }, { name: "optionA", type: "string" }, { name: "optionB", type: "string" }, { name: "totalA", type: "uint256" }, { name: "totalB", type: "uint256" }, { name: "deadline", type: "uint256" }, { name: "result", type: "uint8" }, { name: "resolved", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyBets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalBets", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

function BetCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBet", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const [stakeAmt, setStakeAmt] = useState("0.01");
  if (!data) return null;
  const [creator, question, optionA, optionB, totalA, totalB, deadline, result, resolved] = data as [string, string, string, string, bigint, bigint, bigint, number, boolean, bigint];
  const ended = Date.now() / 1000 > Number(deadline);
  const total = totalA + totalB;
  const pctA = total > 0n ? Number(totalA * 100n / total) : 50;
  const isCreator = address?.toLowerCase() === creator.toLowerCase();
  return (
    <div style={s.card}>
      <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 16 }}>{question}</div>
      <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
        <div style={{ flex: pctA, background: "#4ade8022", border: "1px solid #4ade80", borderRadius: "6px 0 0 6px", padding: "6px 10px", fontSize: 13 }}>
          <div style={{ color: "#4ade80", fontWeight: 600 }}>{optionA}</div>
          <div style={{ color: "#64748b" }}>{formatEther(totalA)} ETH ({pctA}%)</div>
        </div>
        <div style={{ flex: 100 - pctA, background: "#fb718522", border: "1px solid #fb7185", borderRadius: "0 6px 6px 0", padding: "6px 10px", fontSize: 13 }}>
          <div style={{ color: "#fb7185", fontWeight: 600 }}>{optionB}</div>
          <div style={{ color: "#64748b" }}>{formatEther(totalB)} ETH ({100 - pctA}%)</div>
        </div>
      </div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>{ended ? "Ended" : `${Math.ceil((Number(deadline) - Date.now() / 1000) / 3600)}h left`} {resolved ? `• Resolved: Option ${result === 1 ? "A" : "B"}` : ""}</div>
      {!ended && !resolved && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" as const }}>
          <input type="number" style={{ ...s.input, width: 100, marginBottom: 0 }} value={stakeAmt} onChange={e => setStakeAmt(e.target.value)} />
          <button style={{ ...s.btn, background: "#4ade80", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "stakeA", args: [id], value: parseEther(stakeAmt || "0") })} disabled={isPending || isLoading}>Bet A</button>
          <button style={{ ...s.btn, background: "#fb7185", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "stakeB", args: [id], value: parseEther(stakeAmt || "0") })} disabled={isPending || isLoading}>Bet B</button>
        </div>
      )}
      {ended && !resolved && isCreator && (
        <div style={{ display: "flex", gap: 8 }}>
          <button style={{ ...s.btn, background: "#4ade80" }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "resolve", args: [id, 1] })}>A Wins</button>
          <button style={{ ...s.btn, background: "#fb7185" }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "resolve", args: [id, 2] })}>B Wins</button>
        </div>
      )}
      {resolved && <button style={s.btn} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "claim", args: [id] })}>Claim Winnings</button>}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"bets" | "create">("bets");
  const [form, setForm] = useState({ question: "", optA: "", optB: "", hours: "24" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalBets" });
  const ids = Array.from({ length: Number(total ?? 0) }, (_, i) => BigInt(i)).reverse().slice(0, 10);

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🎲 BetPool</div><div style={{ fontSize: 13, color: "#64748b" }}>Predict & win together • {total?.toString() ?? 0} bets</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to bet or create pools</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "bets")} onClick={() => setTab("bets")}>Active Bets</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create Bet</button>
          </div>
          {tab === "bets" && <div>{ids.map(id => <BetCard key={id.toString()} id={id} />)}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <label style={s.label}>Question</label>
              <input style={s.input} value={form.question} onChange={e => setForm({ ...form, question: e.target.value })} placeholder="Will ETH hit $10k by end of year?" />
              <label style={s.label}>Option A</label>
              <input style={s.input} value={form.optA} onChange={e => setForm({ ...form, optA: e.target.value })} placeholder="Yes" />
              <label style={s.label}>Option B</label>
              <input style={s.input} value={form.optB} onChange={e => setForm({ ...form, optB: e.target.value })} placeholder="No" />
              <label style={s.label}>Duration (hours)</label>
              <input type="number" style={s.input} value={form.hours} onChange={e => setForm({ ...form, hours: e.target.value })} />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [form.question, form.optA, form.optB, BigInt(form.hours || "24")] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Create Bet Pool"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
