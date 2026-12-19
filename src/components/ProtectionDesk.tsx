"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  SlidersVertical,
  Wallet,
} from "lucide-react";
import { defineChain, encodeFunctionData, formatUnits, isAddress, parseAbi, parseUnits } from "viem";
import { Header } from "./Header";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

export const ROBINHOOD_CHAIN = defineChain({
  id: 4663,
  name: "Robinhood Chain",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.mainnet.chain.robinhood.com"] },
  },
  blockExplorers: {
    default: {
      name: "Robinhood Chain Blockscout",
      url: "https://robinhoodchain.blockscout.com",
    },
  },
  contracts: {
    multicall3: { address: "0xcA11bde05977b3631167028862bE2a173976CA11" },
  },
});

const CHAIN_HEX = "0x1237";
const MORPHO_ADDRESS = "0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010" as const;
const EXPLORER_URL = "https://robinhoodchain.blockscout.com";

const MORPHO_ABI = [
  {
    type: "function",
    name: "position",
    stateMutability: "view",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "user", type: "address" },
    ],
    outputs: [
      { name: "supplyShares", type: "uint256" },
      { name: "borrowShares", type: "uint128" },
      { name: "collateral", type: "uint128" },
    ],
  },
  {
    type: "function",
    name: "market",
    stateMutability: "view",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [
      { name: "totalSupplyAssets", type: "uint128" },
      { name: "totalSupplyShares", type: "uint128" },
      { name: "totalBorrowAssets", type: "uint128" },
      { name: "totalBorrowShares", type: "uint128" },
      { name: "lastUpdate", type: "uint128" },
      { name: "fee", type: "uint128" },
    ],
  },
  {
    type: "function",
    name: "idToMarketParams",
    stateMutability: "view",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [
      { name: "loanToken", type: "address" },
      { name: "collateralToken", type: "address" },
      { name: "oracle", type: "address" },
      { name: "irm", type: "address" },
      { name: "lltv", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "isAuthorized",
    stateMutability: "view",
    inputs: [
      { name: "authorizer", type: "address" },
      { name: "authorized", type: "address" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "setAuthorization",
    stateMutability: "nonpayable",
    inputs: [
      { name: "authorized", type: "address" },
      { name: "newIsAuthorized", type: "bool" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "supplyCollateral",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "marketParams",
        type: "tuple",
        components: [
          { name: "loanToken", type: "address" },
          { name: "collateralToken", type: "address" },
          { name: "oracle", type: "address" },
          { name: "irm", type: "address" },
          { name: "lltv", type: "uint256" },
        ],
      },
      { name: "assets", type: "uint256" },
      { name: "onBehalf", type: "address" },
      { name: "data", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "repay",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "marketParams",
        type: "tuple",
        components: [
          { name: "loanToken", type: "address" },
          { name: "collateralToken", type: "address" },
          { name: "oracle", type: "address" },
          { name: "irm", type: "address" },
          { name: "lltv", type: "uint256" },
        ],
      },
      { name: "assets", type: "uint256" },
      { name: "shares", type: "uint256" },
      { name: "onBehalf", type: "address" },
      { name: "data", type: "bytes" },
    ],
    outputs: [
      { name: "assetsRepaid", type: "uint256" },
      { name: "sharesRepaid", type: "uint256" },
    ],
  },
] as const;

type ReplayStep = {
  step: number;
  label: string;
  headline: string;
  detail: string;
  ltvPct: number;
  lltvPct: number;
  bufferPct: number;
  collateralUsd: number;
  borrowedUsd: number;
  oracleStatus: string;
  multiplier: string;
  tone: "safe" | "watch" | "danger" | "recovered";
  sourceTag: string;
};

const REPLAY_ON_STEPS: ReplayStep[] = [
  {
    step: 0,
    label: "1. Healthy Loan",
    headline: "NVDA / USDG Morpho loan is healthy",
    detail:
      "120 NVDA stock-token shares ($16,608) backing $8,968 USDG borrowed. Safety buffer sits comfortably at 32.0%.",
    ltvPct: 54.0,
    lltvPct: 86.0,
    bufferPct: 32.0,
    collateralUsd: 16608,
    borrowedUsd: 8968,
    oracleStatus: "OK",
    multiplier: "1.0x",
    tone: "safe",
    sourceTag: "Baseline position",
  },
  {
    step: 1,
    label: "2. Split Detected",
    headline: "Quicknode Stock Token API flags scheduled 4-for-1 split",
    detail:
      "Pending NVDA multiplier change (1.0x -> 4.0x) detected. Chainlink price feed reports PAUSED during the corporate action window.",
    ltvPct: 63.5,
    lltvPct: 86.0,
    bufferPct: 22.5,
    collateralUsd: 14122,
    borrowedUsd: 8968,
    oracleStatus: "PAUSED",
    multiplier: "Pending 4.0x",
    tone: "watch",
    sourceTag: "Quicknode Stock Token API",
  },
  {
    step: 2,
    label: "3. Shock Hits",
    headline: "Feed unpauses into post-split gap, buffer drops to 4.6%",
    detail:
      "Market opens lower after the split and weekend gap. LTV spikes to 81.4% (Liquidation LTV 86.0%). Quicknode Streams delivers the live threshold alert to Cushion.",
    ltvPct: 81.4,
    lltvPct: 86.0,
    bufferPct: 4.6,
    collateralUsd: 11017,
    borrowedUsd: 8968,
    oracleStatus: "REPRICED",
    multiplier: "4.0x",
    tone: "danger",
    sourceTag: "Quicknode Streams / Webhooks",
  },
  {
    step: 3,
    label: "4. Simulated Protection",
    headline: "Simulated: borrower signs a $2,556 USDG Morpho repay, loan saved",
    detail:
      "Rule matched (safety buffer < 12%). Cushion prepares the Morpho repay() for the borrower to sign. In this simulation LTV falls from 81.4% to 58.2% and the safety buffer recovers to 27.8%.",
    ltvPct: 58.2,
    lltvPct: 86.0,
    bufferPct: 27.8,
    collateralUsd: 11017,
    borrowedUsd: 6412,
    oracleStatus: "OK",
    multiplier: "4.0x",
    tone: "recovered",
    sourceTag: "Morpho Blue repay()",
  },
];

const REPLAY_OFF_FINAL: ReplayStep = {
  step: 3,
  label: "4. Liquidated",
  headline: "Without protection, LTV crosses 86.0% and loan is liquidated",
  detail:
    "The protection step was switched off. Continued post-open slippage pushes LTV to 88.1%, past the 86.0% liquidation threshold, triggering forced collateral sale.",
  ltvPct: 88.1,
  lltvPct: 86.0,
  bufferPct: 0.0,
  collateralUsd: 10179,
  borrowedUsd: 8968,
  oracleStatus: "REPRICED",
  multiplier: "4.0x",
  tone: "danger",
  sourceTag: "Liquidation event",
};

type StockTokensResponse = {
  mode: string;
  actions?: Array<{
    symbol: string;
    type: string;
    ratio: string;
    status: string;
    effectiveAt: number;
  }>;
  oracleHealth?: {
    sequencer: { status: string; latestBlockAgeSeconds?: number };
    session: { name: string; mintWindowOpen?: boolean };
    feeds: Array<{
      symbol: string;
      answer: string | null;
      decimals: number | null;
      status: string;
    }>;
  };
};

type LoanItem = {
  id: string;
  marketId: string;
  collateralSymbol: string;
  collateralName: string;
  collateralShares: string;
  collateralUsd: number | null;
  loanSymbol: string;
  borrowedUsd: number | null;
  borrowedAmount?: number;
  ltvPct: number | null;
  lltvPct: number;
  safetyBufferPct: number | null;
  oracleStatus: string;
  upcomingSplit: string | null;
  isExample?: boolean;
  marketParams?: {
    loanToken: string;
    collateralToken: string;
    oracle: string;
    irm: string;
    lltv: string;
  };
  loanDecimals?: number;
  collateralDecimals?: number;
  borrowedRaw?: string;
  collateralRaw?: string;
  oraclePriceRaw?: string | null;
};

type LoansResponse = {
  mode: string;
  note?: string;
  marketsChecked?: number;
  loans: LoanItem[];
};

type MonitorLoan = {
  marketId: string;
  collateralSymbol: string;
  loanSymbol: string;
  ltvPct: number | null;
  lltvPct: number;
  safetyBufferPct: number | null;
  status: "triggered" | "healthy";
  reasons: string[];
  prepared: {
    action: "repay" | "supplyCollateral";
    targetLtvPct: number;
    amountRaw: string;
    amountFormatted: string;
    tokenSymbol: string;
  } | null;
  simulation: SimulationResult | null;
  simulationError: string | null;
};

type MonitorResponse = {
  ok: boolean;
  error?: string;
  checkedAt: string;
  loansChecked: number;
  triggeredCount: number;
  loans: MonitorLoan[];
};

type SimulationResult = {
  action: "repay" | "supplyCollateral";
  marketId: string;
  morphoAddress: string;
  tokenAddress: string;
  tokenSymbol: string;
  tokenDecimals: number;
  amountFormatted: string;
  callerBalanceFormatted: string;
  callerAllowanceFormatted: string;
  hasSufficientBalance: boolean;
  needsApproval: boolean;
  ethCallStatus: "would_succeed" | "reverted";
  ethCallReason: string | null;
  approveCalldata: string;
  actionCalldata: string;
  approveCallStatus?: "would_succeed" | "reverted" | "not_needed";
  afterApprovalStatus?: "would_succeed" | "reverted" | "unavailable";
  afterApprovalReason?: string | null;
  overall?: "ready_to_sign" | "approve_first_then_sign" | "insufficient_balance" | "would_revert";
};

const ERC20_APPROVE_ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
]);
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const PUBLIC_BORROWER_SAMPLE = "0x74B3Bb13Ee674428795877742148C97124EE7358";
const ORACLE_PRICE_SCALE = 10n ** 36n;

type TransfersResponse = {
  mode: string;
  transfers: Array<{
    transferId: string;
    direction: string;
    from: string;
    to: string;
    asset: { symbol?: string; address?: string };
    amount: { value?: string; raw: string };
    block: { height: number };
    tx: { hash: string };
  }>;
};

function shortenHex(v?: string | null) {
  if (!v || v.length < 12) return v || "";
  return `${v.slice(0, 6)}...${v.slice(-4)}`;
}

function formatFeedAnswer(answer: string | null, decimals: number | null) {
  if (!answer || decimals === null) return "N/A";
  const num = Number(answer) / Math.pow(10, decimals);
  return Number.isFinite(num) ? `$${num.toFixed(2)}` : "N/A";
}

function DeskReplayPanel({ autoStart }: { autoStart: boolean }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [autoProtect, setAutoProtect] = useState(true);
  const timersRef = useRef<number[]>([]);

  const steps = autoProtect ? REPLAY_ON_STEPS : [...REPLAY_ON_STEPS.slice(0, 3), REPLAY_OFF_FINAL];
  const current = steps[stepIdx];

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const runReplay = useCallback(() => {
    clearTimers();
    setRunning(true);
    setStepIdx(0);
    timersRef.current = [
      window.setTimeout(() => setStepIdx(1), 1600),
      window.setTimeout(() => setStepIdx(2), 3600),
      window.setTimeout(() => {
        setStepIdx(3);
        setRunning(false);
      }, 5800),
    ];
  }, [clearTimers]);

  const resetReplay = useCallback(() => {
    clearTimers();
    setRunning(false);
    setStepIdx(0);
  }, [clearTimers]);

  useEffect(() => {
    if (autoStart) runReplay();
    return () => clearTimers();
  }, [autoStart, runReplay, clearTimers]);

  const ltvWidth = Math.min(100, Math.max(8, current.ltvPct));
  const barTone =
    current.tone === "danger"
      ? "bg-[#F25F57]"
      : current.tone === "watch"
        ? "bg-[#F0A93B]"
        : "bg-[#2CC49B]";
  const numTone =
    current.tone === "danger"
      ? "text-[#F25F57]"
      : current.tone === "watch"
        ? "text-[#F0A93B]"
        : "text-[#2CC49B]";
  const borderTone =
    current.tone === "danger"
      ? "border-[#F25F57]/40"
      : current.tone === "watch"
        ? "border-[#F0A93B]/40"
        : "border-[#2CC49B]/35";

  return (
    <section
      className={`rounded-2xl border ${borderTone} bg-[var(--obs-1)] p-5 sm:p-6 transition-colors duration-300`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--obs-line)] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0A93B]/40 bg-[#F0A93B]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F0A93B]">
              <Radio className="h-3 w-3" />
              Simulated replay
            </span>
            <span className="inline-flex items-center rounded-full border border-[var(--obs-line)] bg-[var(--obs-0)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--bone-2)]">
              Example data
            </span>
          </div>
          <h1 className="mt-2.5 text-xl font-extrabold tracking-[-0.03em] text-[var(--bone)] sm:text-2xl">
            Stock Split Shock Replay
          </h1>
          <p className="mt-1 text-sm text-[var(--bone-2)]">
            A simulation of how Cushion detects a scheduled split and paused feed, flags the loan, and prepares the protection transaction for the borrower to sign before liquidation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetReplay();
              setAutoProtect((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 font-mono text-xs font-medium transition-colors ${
              autoProtect
                ? "border-[#2CC49B]/45 bg-[#2CC49B]/15 text-[#2CC49B]"
                : "border-[#F25F57]/45 bg-[#F25F57]/15 text-[#F25F57]"
            }`}
          >
            {autoProtect ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldOff className="h-3.5 w-3.5" />}
            <span>Protection step: {autoProtect ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={runReplay}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pine-lit)] px-4 py-2 text-xs font-semibold text-[var(--obs-0)] transition-colors hover:bg-[#3ad8ac] disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{running ? "Running Replay..." : "Run Split Replay"}</span>
          </button>

          <button
            type="button"
            onClick={resetReplay}
            aria-label="Reset replay"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--bone-2)] transition-colors hover:border-[var(--bone-muted)] hover:text-[var(--bone)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Calibrated Buffer Gauge */}
        <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--bone-muted)]">
                NVDA / USDG Morpho Position (Example)
              </div>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className={`font-mono text-4xl font-semibold tabular-nums ${numTone}`}>
                  {current.bufferPct.toFixed(1)}%
                </span>
                <span className="text-xs text-[var(--bone-2)]">safety buffer to liquidation</span>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium ${
                current.tone === "danger"
                  ? "border-[#F25F57]/40 bg-[#F25F57]/12 text-[#F25F57]"
                  : current.tone === "watch"
                    ? "border-[#F0A93B]/40 bg-[#F0A93B]/12 text-[#F0A93B]"
                    : "border-[#2CC49B]/40 bg-[#2CC49B]/12 text-[#2CC49B]"
              }`}
            >
              {current.tone === "danger" ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>{current.label}</span>
            </span>
          </div>

          <div className="mt-5">
            <div className="flex justify-between font-mono text-[11px] text-[var(--bone-muted)]">
              <span>Current LTV: <strong className="text-[var(--bone)] tabular-nums">{current.ltvPct.toFixed(1)}%</strong></span>
              <span className="text-[#F0A93B]">12% trigger (74% LTV)</span>
              <span className="text-[#F25F57]">LLTV {current.lltvPct.toFixed(1)}%</span>
            </div>
            <div className="relative mt-2.5 h-4 w-full overflow-hidden rounded-full bg-[var(--obs-2)]">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${barTone}`}
                style={{ width: `${ltvWidth}%` }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-y-0 z-10 border-l-2 border-dashed border-[#F0A93B]"
                style={{ left: "74%" }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-y-0 z-10 w-0.5 bg-[#F25F57]"
                style={{ left: "86%" }}
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                Current LTV
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--bone)]">
                {current.ltvPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                Liquidation LTV
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--bone)]">
                {current.lltvPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                Borrowed
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--bone)]">
                ${current.borrowedUsd.toLocaleString()}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                Oracle / Split
              </div>
              <div className="mt-1 font-mono text-xs font-semibold text-[var(--bone)]">
                {current.oracleStatus} ({current.multiplier})
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-1)]/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[var(--bone)]">{current.headline}</span>
              <span className="rounded-md border border-[var(--obs-line)] bg-[var(--obs-0)] px-2 py-0.5 font-mono text-[10px] text-[var(--bone-2)]">
                {current.sourceTag}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--bone-2)]">{current.detail}</p>
          </div>
        </div>

        {/* Clickable Execution Timeline */}
        <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--bone-muted)]">
              Execution Timeline
            </span>
            <span className="font-mono text-[11px] text-[var(--pine-lit)]">Click any step</span>
          </div>
          <ol className="mt-3.5 space-y-2.5">
            {steps.map((s, idx) => {
              const active = idx === stepIdx;
              const past = idx < stepIdx;
              return (
                <li key={s.step}>
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      setRunning(false);
                      setStepIdx(idx);
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? "border-[#2CC49B]/55 bg-[var(--obs-1)]"
                        : past
                          ? "border-[var(--obs-line)] bg-[var(--obs-1)]/50 opacity-85 hover:opacity-100"
                          : "border-[var(--obs-line)]/70 bg-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--bone)]">{s.label}</span>
                      <span className="font-mono text-[11px] tabular-nums text-[var(--bone-muted)]">
                        LTV {s.ltvPct.toFixed(1)}%
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-snug text-[var(--bone-2)]">{s.headline}</p>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

function overallLabel(sim: SimulationResult): string {
  switch (sim.overall) {
    case "ready_to_sign":
      return "Ready to sign, simulation succeeds";
    case "approve_first_then_sign":
      return "Approve first (step 1), then the action succeeds";
    case "insufficient_balance":
      return "Wallet lacks the " + sim.tokenSymbol + " needed";
    case "would_revert":
      return "Would revert" + (sim.afterApprovalReason || sim.ethCallReason ? ": " + (sim.afterApprovalReason || sim.ethCallReason) : "");
    default:
      return sim.ethCallStatus === "would_succeed" ? "Would succeed" : "Reverted";
  }
}

export function ProtectionDesk() {
  const searchParams = useSearchParams();
  const initialReplay = searchParams.get("mode") === "replay";

  const [replayMode, setReplayMode] = useState(initialReplay);
  const [addressInput, setAddressInput] = useState("");
  const [inspectedAddress, setInspectedAddress] = useState("");
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [walletNotice, setWalletNotice] = useState<string | null>(null);

  const [stockData, setStockData] = useState<StockTokensResponse | null>(null);
  const [loansData, setLoansData] = useState<LoansResponse | null>(null);
  const [transfersData, setTransfersData] = useState<TransfersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Rule configuration
  const [watchSplit, setWatchSplit] = useState(true);
  const [watchPausedFeed, setWatchPausedFeed] = useState(true);
  const [triggerPct, setTriggerPct] = useState(15);
  const [restorePct, setRestorePct] = useState(28);
  const [actionMode, setActionMode] = useState<"repay" | "collateral">("repay");
  const [selectedLoanId, setSelectedLoanId] = useState<string>("");
  const [customAmountInput, setCustomAmountInput] = useState<string>("");

  // Simulation state (read-only eth_call via /api/simulate-protection)
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);

  // Optional self-run operator authorization (starts empty, never defaults to MORPHO_ADDRESS)
  const [operatorInput, setOperatorInput] = useState<string>("");
  const [authEnable, setAuthEnable] = useState<boolean>(true);
  const [txNotice, setTxNotice] = useState<string | null>(null);

  // Automatic monitoring: while the desk is open it re-reads the live loans on an
  // interval, re-checks the rules, and prepares and simulates the protection action.
  const [monitorOn, setMonitorOn] = useState(true);
  const [monitorIntervalSec, setMonitorIntervalSec] = useState(30);
  const [monitorData, setMonitorData] = useState<MonitorResponse | null>(null);
  const [monitorError, setMonitorError] = useState<string | null>(null);
  const [monitorRunning, setMonitorRunning] = useState(false);
  const [monitorChecks, setMonitorChecks] = useState(0);
  const monitorAddress =
    !replayMode && inspectedAddress && isAddress(inspectedAddress) ? inspectedAddress : "";

  const runMonitorCheck = useCallback(async () => {
    if (!monitorAddress) return;
    setMonitorRunning(true);
    try {
      const res = await fetch("/api/protection/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: monitorAddress,
          triggerPct,
          restorePct,
          watchSplit,
          watchPausedFeed,
          action: actionMode,
        }),
      });
      const json = (await res.json()) as MonitorResponse;
      if (!res.ok || !json.ok) throw new Error(json.error || "Automatic check failed.");
      setMonitorData(json);
      setMonitorError(null);
      setMonitorChecks((n) => n + 1);
    } catch (err) {
      setMonitorError(err instanceof Error ? err.message : "Automatic check failed.");
    } finally {
      setMonitorRunning(false);
    }
  }, [monitorAddress, triggerPct, restorePct, watchSplit, watchPausedFeed, actionMode]);

  useEffect(() => {
    setMonitorData(null);
    setMonitorError(null);
    setMonitorChecks(0);
  }, [monitorAddress]);

  useEffect(() => {
    if (!monitorOn || !monitorAddress) return;
    runMonitorCheck();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") runMonitorCheck();
    }, monitorIntervalSec * 1000);
    return () => window.clearInterval(id);
  }, [monitorOn, monitorAddress, monitorIntervalSec, runMonitorCheck]);

  const fetchDesk = useCallback(async (addr: string, exampleOnly: boolean) => {
    setLoading(true);
    setFetchError(null);
    setSimResult(null);
    setSimError(null);
    const modeQuery = exampleOnly ? "mode=example" : "";
    const addrQuery = addr && isAddress(addr) ? `address=${encodeURIComponent(addr)}` : "";
    const stockUrl = modeQuery ? `/api/stock-tokens?${modeQuery}` : "/api/stock-tokens";
    const qs = [addrQuery, modeQuery].filter(Boolean).join("&");
    const loansUrl = qs ? `/api/loans?${qs}` : "/api/loans";
    const transfersUrl = qs ? `/api/transfers?${qs}` : "/api/transfers";

    try {
      const [sRes, lRes, tRes] = await Promise.all([
        fetch(stockUrl),
        fetch(loansUrl),
        fetch(transfersUrl),
      ]);
      if (!sRes.ok || !lRes.ok || !tRes.ok) {
        throw new Error("One or more Quicknode desk endpoints returned an error.");
      }
      const [sJson, lJson, tJson] = await Promise.all([sRes.json(), lRes.json(), tRes.json()]);
      setStockData(sJson);
      setLoansData(lJson);
      setTransfersData(tJson);
    } catch (err) {
      setFetchError(
        err instanceof Error
          ? err.message
          : "Failed to refresh Quicknode desk endpoints. Showing last loaded state."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDesk(inspectedAddress, replayMode);
  }, [inspectedAddress, replayMode, fetchDesk]);

  // Real (non-example) loans with on-chain marketParams
  const realLoans = useMemo(
    () => (loansData?.loans ?? []).filter((l) => !l.isExample && Boolean(l.marketParams)),
    [loansData]
  );

  // Auto-select the lowest-buffer real loan whenever realLoans changes
  useEffect(() => {
    if (realLoans.length === 0) {
      setSelectedLoanId("");
      return;
    }
    if (!realLoans.some((l) => l.id === selectedLoanId)) {
      const riskiest = [...realLoans].sort(
        (a, b) => (a.safetyBufferPct ?? 999) - (b.safetyBufferPct ?? 999)
      )[0];
      setSelectedLoanId(riskiest.id);
    }
  }, [realLoans, selectedLoanId]);

  const selectedLoan = useMemo(
    () => realLoans.find((l) => l.id === selectedLoanId) ?? null,
    [realLoans, selectedLoanId]
  );

  // Rule evaluation against the selected real loan
  const ruleEvaluation = useMemo(() => {
    if (!selectedLoan) return null;
    const reasons: string[] = [];
    if (selectedLoan.safetyBufferPct !== null && selectedLoan.safetyBufferPct < triggerPct) {
      reasons.push(
        `Safety buffer (${selectedLoan.safetyBufferPct.toFixed(1)}%) is below your ${triggerPct}% trigger`
      );
    }
    if (watchSplit && selectedLoan.upcomingSplit) {
      reasons.push(`Corporate action detected: ${selectedLoan.upcomingSplit}`);
    }
    if (watchPausedFeed && selectedLoan.oracleStatus === "PAUSED") {
      reasons.push("Chainlink equity price feed is PAUSED");
    }
    return {
      triggered: reasons.length > 0,
      reasons,
    };
  }, [selectedLoan, triggerPct, watchSplit, watchPausedFeed]);

  // Compute exact recommended repay / add-collateral amount to reach restorePct for the selected real loan
  const computedAction = useMemo(() => {
    if (!selectedLoan || !selectedLoan.marketParams) return null;
    const loanDec = selectedLoan.loanDecimals ?? 6;
    const collDec = selectedLoan.collateralDecimals ?? 18;
    const borrowedRaw = BigInt(selectedLoan.borrowedRaw ?? "0");
    const collateralRaw = BigInt(selectedLoan.collateralRaw ?? "0");
    const oraclePriceRaw = selectedLoan.oraclePriceRaw ? BigInt(selectedLoan.oraclePriceRaw) : null;

    const targetLtvPct = Math.max(1, selectedLoan.lltvPct - restorePct);
    const targetLtvBps = BigInt(Math.round(targetLtvPct * 100)); // basis points (10000 = 100%)

    let recommendedRaw = 0n;
    if (oraclePriceRaw && oraclePriceRaw > 0n && borrowedRaw > 0n) {
      const collValueRaw = (collateralRaw * oraclePriceRaw) / ORACLE_PRICE_SCALE;
      if (actionMode === "repay") {
        const targetDebtRaw = (collValueRaw * targetLtvBps) / 10000n;
        if (borrowedRaw > targetDebtRaw) {
          recommendedRaw = borrowedRaw - targetDebtRaw;
        }
      } else {
        const targetCollValueRaw = (borrowedRaw * 10000n) / targetLtvBps;
        if (targetCollValueRaw > collValueRaw) {
          const addValueRaw = targetCollValueRaw - collValueRaw;
          recommendedRaw = (addValueRaw * ORACLE_PRICE_SCALE + oraclePriceRaw - 1n) / oraclePriceRaw;
        }
      }
    }

    const activeDecimals = actionMode === "repay" ? loanDec : collDec;
    const activeSymbol = actionMode === "repay" ? selectedLoan.loanSymbol : selectedLoan.collateralSymbol;
    const activeToken =
      actionMode === "repay"
        ? selectedLoan.marketParams.loanToken
        : selectedLoan.marketParams.collateralToken;

    let amountRaw = recommendedRaw;
    const trimmedCustom = customAmountInput.trim();
    if (trimmedCustom) {
      try {
        const parsed = parseUnits(trimmedCustom, activeDecimals);
        if (parsed > 0n) amountRaw = parsed;
      } catch {
        // Keep recommendedRaw if custom input is malformed
      }
    }

    const marketParams = {
      loanToken: selectedLoan.marketParams.loanToken as `0x${string}`,
      collateralToken: selectedLoan.marketParams.collateralToken as `0x${string}`,
      oracle: selectedLoan.marketParams.oracle as `0x${string}`,
      irm: selectedLoan.marketParams.irm as `0x${string}`,
      lltv: BigInt(selectedLoan.marketParams.lltv),
    };

    const onBehalf = (
      inspectedAddress && isAddress(inspectedAddress)
        ? inspectedAddress
        : connectedWallet || ZERO_ADDRESS
    ) as `0x${string}`;

    const approveCalldata =
      amountRaw > 0n
        ? encodeFunctionData({
            abi: ERC20_APPROVE_ABI,
            functionName: "approve",
            args: [MORPHO_ADDRESS, amountRaw],
          })
        : null;

    const actionCalldata =
      amountRaw > 0n && onBehalf !== ZERO_ADDRESS
        ? actionMode === "repay"
          ? encodeFunctionData({
              abi: MORPHO_ABI,
              functionName: "repay",
              args: [marketParams, amountRaw, 0n, onBehalf, "0x"],
            })
          : encodeFunctionData({
              abi: MORPHO_ABI,
              functionName: "supplyCollateral",
              args: [marketParams, amountRaw, onBehalf, "0x"],
            })
        : null;

    return {
      recommendedRaw,
      recommendedFormatted: formatUnits(recommendedRaw, activeDecimals),
      amountRaw,
      amountFormatted: formatUnits(amountRaw, activeDecimals),
      activeSymbol,
      activeToken,
      approveCalldata,
      actionCalldata,
    };
  }, [selectedLoan, restorePct, actionMode, customAmountInput, inspectedAddress, connectedWallet]);

  // Reset simulation output when inputs change
  useEffect(() => {
    setSimResult(null);
    setSimError(null);
  }, [selectedLoanId, actionMode, restorePct, customAmountInput]);

  const handleInspect = (e: React.FormEvent) => {
    e.preventDefault();
    setWalletNotice(null);
    const trimmed = addressInput.trim();
    if (!trimmed) {
      setInspectedAddress("");
      return;
    }
    if (!isAddress(trimmed)) {
      setWalletNotice("Enter a valid 0x Ethereum / Robinhood Chain address.");
      return;
    }
    setReplayMode(false);
    setInspectedAddress(trimmed);
  };

  const handleInspectPublicBorrower = () => {
    setWalletNotice(null);
    setReplayMode(false);
    setAddressInput(PUBLIC_BORROWER_SAMPLE);
    setInspectedAddress(PUBLIC_BORROWER_SAMPLE);
  };

  const handleConnectWallet = async () => {
    setWalletNotice(null);
    if (!window.ethereum) {
      setWalletNotice(
        "No browser wallet detected. Paste any Robinhood Chain address above to inspect."
      );
      return;
    }
    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      if (!accounts || accounts.length === 0) {
        setWalletNotice("Wallet connection returned no account.");
        return;
      }
      const acct = accounts[0];
      setConnectedWallet(acct);
      setAddressInput(acct);
      setInspectedAddress(acct);
      setReplayMode(false);
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: CHAIN_HEX }],
        });
        setWalletNotice("Connected on Robinhood Chain (4663)");
      } catch {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: CHAIN_HEX,
                chainName: "Robinhood Chain",
                nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
                rpcUrls: ["https://rpc.mainnet.chain.robinhood.com"],
                blockExplorerUrls: [EXPLORER_URL],
              },
            ],
          });
          setWalletNotice("Added and connected on Robinhood Chain (4663)");
        } catch {
          setWalletNotice(
            "Connected wallet. Switch network to Robinhood Chain (4663) to sign transactions."
          );
        }
      }
    } catch (err) {
      setWalletNotice(err instanceof Error ? err.message : "Wallet connection cancelled.");
    }
  };

  const handleSimulateProtection = async () => {
    if (!selectedLoan || !computedAction || computedAction.amountRaw <= 0n) return;
    setSimLoading(true);
    setSimError(null);
    setSimResult(null);
    try {
      const res = await fetch("/api/simulate-protection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketId: selectedLoan.marketId,
          borrower: inspectedAddress,
          caller: connectedWallet || inspectedAddress,
          action: actionMode === "repay" ? "repay" : "supplyCollateral",
          amountRaw: computedAction.amountRaw.toString(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setSimError(json.error || "Simulation failed.");
      } else {
        setSimResult(json.simulation);
      }
    } catch (err) {
      setSimError(err instanceof Error ? err.message : "Simulation request failed.");
    } finally {
      setSimLoading(false);
    }
  };

  const handleSendTx = async (to: string, data: string, label: string) => {
    setTxNotice(null);
    if (!connectedWallet || !window.ethereum) {
      setTxNotice(`Connect a browser wallet on Robinhood Chain (4663) to sign ${label}.`);
      return;
    }
    try {
      const hash = (await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [{ from: connectedWallet, to, data }],
      })) as string;
      setTxNotice(`${label} submitted: ${hash}`);
    } catch (err) {
      setTxNotice(err instanceof Error ? err.message : "Transaction cancelled.");
    }
  };

  const operatorValidation = useMemo(() => {
    const trimmed = operatorInput.trim();
    if (!trimmed) return { valid: false, error: null as string | null, calldata: null as string | null };
    if (!isAddress(trimmed)) {
      return { valid: false, error: "Enter a valid 0x operator address.", calldata: null };
    }
    if (trimmed.toLowerCase() === MORPHO_ADDRESS.toLowerCase()) {
      return {
        valid: false,
        error: "Do not authorize the Morpho Blue contract itself. Enter your own keeper or operator address.",
        calldata: null,
      };
    }
    if (trimmed.toLowerCase() === ZERO_ADDRESS) {
      return { valid: false, error: "Cannot authorize the zero address.", calldata: null };
    }
    const calldata = encodeFunctionData({
      abi: MORPHO_ABI,
      functionName: "setAuthorization",
      args: [trimmed as `0x${string}`, authEnable],
    });
    return { valid: true, error: null, calldata };
  }, [operatorInput, authEnable]);

  return (
    <div className="desk-shell min-h-screen flex flex-col bg-[var(--obs-0)] text-[var(--bone)]">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Wallet Toolbar */}
        <section className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <form onSubmit={handleInspect} className="flex flex-1 flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Paste Robinhood Chain wallet address (0x...)"
                aria-label="Robinhood Chain wallet address"
                className="flex-1 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-[var(--bone)] placeholder-[var(--bone-muted)] focus:border-[var(--pine-lit)] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-2)] px-4 py-2.5 text-sm font-semibold text-[var(--bone)] transition-colors hover:border-[var(--bone-muted)]"
              >
                Inspect Wallet
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleConnectWallet}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--pine-lit)]/40 bg-[var(--pine-lit)]/12 px-3.5 py-2.5 text-sm font-semibold text-[var(--pine-lit)] transition-colors hover:bg-[var(--pine-lit)]/20"
              >
                <Wallet className="h-4 w-4" />
                <span>{connectedWallet ? shortenHex(connectedWallet) : "Connect Wallet"}</span>
              </button>

              <button
                type="button"
                onClick={() => setReplayMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  replayMode
                    ? "border-[#F0A93B]/50 bg-[#F0A93B]/15 text-[#F0A93B]"
                    : "border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--bone-2)] hover:text-[var(--bone)]"
                }`}
              >
                <Radio className="h-4 w-4" />
                <span>{replayMode ? "Simulated Replay: ON" : "Simulated Split Replay"}</span>
              </button>

              <button
                type="button"
                onClick={() => fetchDesk(inspectedAddress, replayMode)}
                aria-label="Refresh data"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--bone-2)] transition-colors hover:border-[var(--bone-muted)] hover:text-[var(--bone)]"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {walletNotice && (
            <p className="mt-3 font-mono text-xs text-[#F0A93B]">{walletNotice}</p>
          )}
        </section>

        {/* Fetch Error Banner */}
        {fetchError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-[#F25F57]/40 bg-[#F25F57]/12 px-4 py-3 text-xs text-[#F25F57]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{fetchError}</span>
          </div>
        )}

        {/* Interactive Split-Shock Replay (shown when Simulated Replay is toggled on or ?mode=replay) */}
        {replayMode && <DeskReplayPanel autoStart={initialReplay} />}

        {/* Loans + Oracle Watch */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Morpho Stock-Token Loans */}
          <section className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--bone)]">Morpho Stock-Token Loans</h2>
                <p className="mt-0.5 font-mono text-xs text-[var(--bone-muted)]">
                  Contract {shortenHex(MORPHO_ADDRESS)} on Robinhood Chain
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                  loansData?.mode === "live"
                    ? "border-[#2CC49B]/40 bg-[#2CC49B]/12 text-[#2CC49B]"
                    : loansData?.mode === "example"
                      ? "border-[#F0A93B]/40 bg-[#F0A93B]/12 text-[#F0A93B]"
                      : "border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--bone-muted)]"
                }`}
              >
                {loansData?.mode === "live"
                  ? "Live RPC"
                  : loansData?.mode === "example"
                    ? "Example data"
                    : "Enter wallet"}
              </span>
            </div>

            {loansData?.note && (
              <p className="mt-3 rounded-lg border border-[var(--obs-line)] bg-[var(--obs-0)] px-3 py-2 text-xs text-[var(--bone-2)]">
                {loansData.note}
              </p>
            )}

            <div className="mt-4 space-y-3.5">
              {loansData?.mode === "idle" ? (
                <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-6 text-center space-y-3">
                  <p className="text-sm text-[var(--bone-2)]">
                    Connect your browser wallet or paste any Robinhood Chain address above to scan{" "}
                    {loansData.marketsChecked ?? 236} verified Morpho stock-token markets live.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleInspectPublicBorrower}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--pine-lit)]/40 bg-[var(--pine-lit)]/12 px-3.5 py-2 text-xs font-semibold text-[var(--pine-lit)] hover:bg-[var(--pine-lit)]/20 transition-colors"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      <span>Inspect live public borrower (SPY &amp; QQQ)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplayMode(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F0A93B]/40 bg-[#F0A93B]/10 px-3.5 py-2 text-xs font-semibold text-[#F0A93B] hover:bg-[#F0A93B]/20 transition-colors"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Open Simulated Split Replay</span>
                    </button>
                  </div>
                </div>
              ) : loansData && loansData.loans.length === 0 ? (
                <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-6 text-center text-sm text-[var(--bone-2)]">
                  No active Morpho stock-token borrow positions found for this wallet.
                </div>
              ) : (
                (loansData?.loans ?? []).map((loan) => {
                  const buffer = loan.safetyBufferPct;
                  const barColor =
                    buffer === null
                      ? "bg-[var(--bone-muted)]"
                      : buffer < triggerPct
                        ? "bg-[#F25F57]"
                        : buffer < triggerPct + 12 || loan.oracleStatus === "PAUSED"
                          ? "bg-[#F0A93B]"
                          : "bg-[#2CC49B]";
                  const ltvWidth =
                    loan.ltvPct === null ? 0 : Math.min(100, Math.max(loan.ltvPct > 0 ? 2 : 0, loan.ltvPct));
                  const triggerLtv = Math.max(10, loan.lltvPct - triggerPct);
                  const isSelected = !loan.isExample && loan.id === selectedLoanId;

                  return (
                    <div
                      key={loan.id}
                      onClick={() => {
                        if (!loan.isExample && loan.marketParams) setSelectedLoanId(loan.id);
                      }}
                      className={`rounded-xl border bg-[var(--obs-0)] p-4 transition-colors ${
                        !loan.isExample && loan.marketParams ? "cursor-pointer" : ""
                      } ${
                        isSelected
                          ? "border-[var(--pine-lit)]/70"
                          : "border-[var(--obs-line)] hover:border-[var(--bone-muted)]/60"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[var(--obs-2)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--bone)]">
                            {loan.collateralSymbol} / {loan.loanSymbol}
                          </span>
                          <span className="text-xs text-[var(--bone-2)]">{loan.collateralName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <span className="rounded-full border border-[var(--pine-lit)]/40 bg-[var(--pine-lit)]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--pine-lit)]">
                              Selected for protection
                            </span>
                          )}
                          {loan.isExample && (
                            <span className="rounded-full border border-[var(--obs-line)] bg-[var(--obs-1)] px-2 py-0.5 font-mono text-[10px] text-[var(--bone-muted)]">
                              Example data
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                              loan.oracleStatus === "PAUSED"
                                ? "bg-[#F25F57]/15 text-[#F25F57]"
                                : "bg-[#2CC49B]/15 text-[#2CC49B]"
                            }`}
                          >
                            {loan.oracleStatus === "PAUSED" ? (
                              <AlertTriangle className="h-3 w-3" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {loan.oracleStatus === "UNKNOWN" ? "Feed status unavailable" : `Feed ${loan.oracleStatus}`}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3.5 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-[var(--bone-muted)]">Collateral</div>
                          <div className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--bone)]">
                            {loan.collateralShares} {loan.collateralSymbol}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--bone-muted)]">Borrowed</div>
                          <div className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--bone)]">
                            {loan.borrowedUsd !== null
                              ? `$${loan.borrowedUsd.toLocaleString()}`
                              : loan.borrowedAmount !== undefined
                                ? loan.borrowedAmount.toLocaleString(undefined, { maximumFractionDigits: 6 })
                                : "Unavailable"}{" "}
                            {loan.loanSymbol}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--bone-muted)]">LTV / LLTV</div>
                          <div className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--bone)]">
                            {loan.ltvPct === null ? "Unavailable" : `${loan.ltvPct.toFixed(1)}%`} /{" "}
                            {loan.lltvPct.toFixed(1)}%
                          </div>
                        </div>
                      </div>

                      <div className="mt-3.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--bone-muted)]">
                            Safety buffer before liquidation
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-[var(--bone)]">
                            {loan.safetyBufferPct === null
                              ? "Unavailable"
                              : `${loan.safetyBufferPct.toFixed(1)}%`}
                          </span>
                        </div>
                        <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--obs-2)]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${ltvWidth}%` }}
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-y-0 border-l-2 border-dashed border-[#F0A93B]"
                            style={{ left: `${triggerLtv}%` }}
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-y-0 w-0.5 bg-[#F25F57]"
                            style={{ left: `${loan.lltvPct}%` }}
                          />
                        </div>
                      </div>

                      {loan.upcomingSplit && (
                        <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#F0A93B]/35 bg-[#F0A93B]/10 px-2.5 py-1 text-xs font-medium text-[#F0A93B]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>{loan.upcomingSplit}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Stock Event & Oracle Watch */}
          <section className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-5 sm:p-6 lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--bone)]">Stock Event &amp; Oracle Watch</h2>
                <p className="mt-0.5 font-mono text-xs text-[var(--bone-muted)]">
                  Quicknode Stock Token API
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                  stockData?.mode === "live"
                    ? "border-[#2CC49B]/40 bg-[#2CC49B]/12 text-[#2CC49B]"
                    : "border-[#F0A93B]/40 bg-[#F0A93B]/12 text-[#F0A93B]"
                }`}
              >
                {stockData?.mode === "live" ? "Live RPC" : "Example data"}
              </span>
            </div>

            {stockData?.oracleHealth && (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                    <Clock className="h-3 w-3" />
                    <span>US Equity Session</span>
                  </div>
                  <div className="mt-1.5 font-mono text-sm font-bold text-[var(--bone)]">
                    {stockData.oracleHealth.session.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--bone-muted)]">
                    {stockData.oracleHealth.session.name === "CLOSED"
                      ? "Weekend / closed gap watch"
                      : stockData.oracleHealth.session.mintWindowOpen
                        ? "Mint/burn window open"
                        : "Mint/burn window closed"}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                    <Activity className="h-3 w-3 text-[#2CC49B]" />
                    <span>Sequencer Health</span>
                  </div>
                  <div className="mt-1.5 font-mono text-sm font-bold text-[#2CC49B]">
                    {stockData.oracleHealth.sequencer.status}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[var(--bone-muted)]">
                    Block age: {stockData.oracleHealth.sequencer.latestBlockAgeSeconds ?? 0}s
                  </div>
                </div>
              </div>
            )}

            <div>
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--bone-muted)]">
                Corporate Actions
              </h3>
              <div className="mt-2.5 space-y-2">
                {(stockData?.actions ?? []).slice(0, 4).map((act, idx) => (
                  <div
                    key={`${act.symbol}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[var(--bone)]">{act.symbol}</span>
                        <span className="rounded bg-[var(--obs-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--bone-2)]">
                          {act.type}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--bone-muted)]">
                        Ratio {act.ratio}x
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        act.status === "SCHEDULED"
                          ? "bg-[#F0A93B]/15 text-[#F0A93B]"
                          : "bg-[var(--obs-2)] text-[var(--bone-2)]"
                      }`}
                    >
                      {act.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--bone-muted)]">
                Chainlink Feeds
              </h3>
              <div className="mt-2.5 space-y-2">
                {(stockData?.oracleHealth?.feeds ?? []).slice(0, 5).map((feed, idx) => (
                  <div
                    key={`${feed.symbol}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] px-3.5 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-[var(--bone)]">{feed.symbol}</span>
                      <span className="font-mono tabular-nums text-[var(--bone-2)]">
                        {formatFeedAnswer(feed.answer, feed.decimals)}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        feed.status === "OK"
                          ? "bg-[#2CC49B]/15 text-[#2CC49B]"
                          : feed.status === "PAUSED" || feed.status === "STALE"
                            ? "bg-[#F25F57]/15 text-[#F25F57]"
                            : "bg-[#F0A93B]/15 text-[#F0A93B]"
                      }`}
                    >
                      {feed.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {monitorAddress && (
          <section className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--pine-lit)]">
                  <Activity className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[var(--bone)]">Automatic Protection Monitor</h2>
                  <p className="mt-0.5 text-xs text-[var(--bone-2)]">
                    Re-reads these live Morpho loans every {monitorIntervalSec}s while this page is open, checks your rules, and prepares and simulates the protection transaction when a rule triggers.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Check interval"
                  value={monitorIntervalSec}
                  onChange={(e) => setMonitorIntervalSec(Number(e.target.value))}
                  className="rounded-full border border-[var(--obs-line)] bg-[var(--obs-0)] px-3 py-1 font-mono text-[11px] text-[var(--bone)]"
                >
                  <option value={15}>Every 15s</option>
                  <option value={30}>Every 30s</option>
                  <option value={60}>Every 60s</option>
                </select>
                <button
                  type="button"
                  onClick={() => setMonitorOn((v) => !v)}
                  className={monitorOn
                      ? "rounded-full border px-3 py-1 font-mono text-[11px] font-medium border-[#2CC49B]/35 bg-[#2CC49B]/12 text-[#2CC49B]"
                      : "rounded-full border px-3 py-1 font-mono text-[11px] font-medium border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--bone-2)]"
                  }
                >
                  Monitoring: {monitorOn ? "ON" : "PAUSED"}
                </button>
                <button
                  type="button"
                  onClick={runMonitorCheck}
                  disabled={monitorRunning}
                  className="rounded-full border border-[var(--obs-line)] bg-[var(--obs-2)] px-3 py-1 font-mono text-[11px] text-[var(--bone)] disabled:opacity-50"
                >
                  {monitorRunning ? "Checking..." : "Check now"}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-[var(--bone-muted)]">
              <span>
                Last check:{" "}
                {monitorData ? new Date(monitorData.checkedAt).toLocaleTimeString() : monitorRunning ? "running" : "none yet"}
              </span>
              <span>Checks this session: {monitorChecks}</span>
              {monitorData && <span>Loans watched: {monitorData.loansChecked}</span>}
            </div>

            {monitorError && <p className="mt-3 font-mono text-xs text-[#F0A93B] break-all">{monitorError}</p>}

            {monitorData && (
              <>
                <div
                  className={monitorData.triggeredCount > 0
                      ? "mt-4 rounded-xl border p-3 text-xs font-semibold border-[#F0A93B]/45 bg-[#F0A93B]/10 text-[#F0A93B]"
                      : "mt-4 rounded-xl border p-3 text-xs font-semibold border-[#2CC49B]/35 bg-[#2CC49B]/10 text-[#2CC49B]"
                  }
                >
                  {monitorData.loansChecked === 0
                    ? "No open Morpho stock-token loans found for this address."
                    : monitorData.triggeredCount > 0
                      ? "ALERT: " + monitorData.triggeredCount + " of " + monitorData.loansChecked + " loans triggered your rules. Protection actions are prepared below."
                      : "All " + monitorData.loansChecked + " watched loans are healthy under your rules."}
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {monitorData.loans.map((l) => (
                    <div key={l.marketId} className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--bone)]">
                          {l.collateralSymbol} / {l.loanSymbol}
                        </span>
                        <span
                          className={l.status === "triggered" ? "font-mono text-[10px] font-semibold text-[#F0A93B]" : "font-mono text-[10px] font-semibold text-[#2CC49B]"}
                        >
                          {l.status === "triggered" ? "TRIGGERED" : "HEALTHY"}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-[var(--bone-2)]">
                        LTV {l.ltvPct !== null ? l.ltvPct.toFixed(1) + "%" : "Unavailable"} | LLTV {l.lltvPct.toFixed(0)}% | Buffer{" "}
                        {l.safetyBufferPct !== null ? l.safetyBufferPct.toFixed(1) + "%" : "Unavailable"}
                      </div>
                      {l.reasons.map((r) => (
                        <div key={r} className="mt-1 text-[11px] text-[#F0A93B]">
                          {r}
                        </div>
                      ))}
                      {l.prepared && (
                        <div className="mt-2 rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-2 text-[11px] text-[var(--bone-2)]">
                          <div>
                            Prepared: {l.prepared.action === "repay" ? "Repay" : "Add collateral"}{" "}
                            <span className="font-mono font-semibold text-[var(--bone)]">
                              {Number(l.prepared.amountFormatted).toLocaleString(undefined, { maximumFractionDigits: 6 })}{" "}
                              {l.prepared.tokenSymbol}
                            </span>{" "}
                            to restore a {restorePct}% buffer
                          </div>
                          {l.simulation && (
                            <div className="mt-1 font-mono text-[10px]">
                              Simulation: <span className="font-semibold">{overallLabel(l.simulation)}</span>
                            </div>
                          )}
                          {l.simulationError && <div className="mt-1 break-all text-[#F0A93B]">{l.simulationError}</div>}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLoanId(
                                realLoans.find((rl) => rl.marketId.toLowerCase() === l.marketId.toLowerCase())?.id ?? selectedLoanId
                              );
                              setCustomAmountInput("");
                            }}
                            className="mt-2 rounded-lg border border-[var(--obs-line)] bg-[var(--obs-2)] px-2.5 py-1 font-mono text-[10px] text-[var(--bone)]"
                          >
                            Review and sign below
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-[var(--bone-muted)]">
                  Monitoring, rule checks, sizing and simulation run automatically. Sending the prepared transaction needs your wallet signature, and the repay or collateral tokens plus ETH for gas.
                </p>
              </>
            )}
          </section>
        )}

        {/* Protection Rules, Real Morpho Transaction Builder & Optional Operator Authorization */}
        <section className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--pine-lit)]">
                <SlidersVertical className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[var(--bone)]">
                  Protection Rules &amp; Morpho Transaction Builder
                </h2>
                <p className="mt-0.5 text-xs text-[var(--bone-2)]">
                  Evaluates your real Morpho loan against your buffer rules, simulates on Robinhood Chain (4663), and builds real Morpho Blue transactions for wallet signing.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2CC49B]/35 bg-[#2CC49B]/12 px-3 py-1 font-mono text-[11px] font-medium text-[#2CC49B]">
              <Lock className="h-3 w-3" />
              Repay or Add Collateral Only
            </span>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Left: Rule Controls & Live Rule Evaluation */}
            <div className="space-y-4 lg:col-span-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3.5">
                  <div>
                    <div className="text-xs font-semibold text-[var(--bone)]">
                      Scheduled Stock Split
                    </div>
                    <div className="text-[11px] text-[var(--bone-muted)]">
                      Flag ahead of multiplier change
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={watchSplit}
                    onChange={(e) => setWatchSplit(e.target.checked)}
                    className="h-4 w-4 accent-[#2CC49B]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3.5">
                  <div>
                    <div className="text-xs font-semibold text-[var(--bone)]">Paused Price Feed</div>
                    <div className="text-[11px] text-[var(--bone-muted)]">
                      Flag when oracle pauses
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={watchPausedFeed}
                    onChange={(e) => setWatchPausedFeed(e.target.checked)}
                    className="h-4 w-4 accent-[#2CC49B]"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-4 space-y-4">
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--bone-2)]">
                      Trigger when safety buffer drops below
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#F0A93B]">
                      {triggerPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={30}
                    value={triggerPct}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setTriggerPct(next);
                      if (restorePct < next + 4) setRestorePct(Math.min(45, next + 4));
                    }}
                    className="mt-2 w-full accent-[#F0A93B]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--bone-2)]">Restore safety buffer back to</span>
                    <span className="font-mono font-semibold tabular-nums text-[#2CC49B]">
                      {restorePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={Math.max(triggerPct + 4, 15)}
                    max={45}
                    value={restorePct}
                    onChange={(e) => setRestorePct(Number(e.target.value))}
                    className="mt-2 w-full accent-[#2CC49B]"
                  />
                </div>

                <div>
                  <div className="text-xs text-[var(--bone-2)] mb-2">Protection action</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActionMode("repay");
                        setCustomAmountInput("");
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        actionMode === "repay"
                          ? "border-[#2CC49B]/50 bg-[#2CC49B]/15 text-[#2CC49B]"
                          : "border-[var(--obs-line)] bg-[var(--obs-1)] text-[var(--bone-2)] hover:text-[var(--bone)]"
                      }`}
                    >
                      Repay Debt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionMode("collateral");
                        setCustomAmountInput("");
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        actionMode === "collateral"
                          ? "border-[#2CC49B]/50 bg-[#2CC49B]/15 text-[#2CC49B]"
                          : "border-[var(--obs-line)] bg-[var(--obs-1)] text-[var(--bone-2)] hover:text-[var(--bone)]"
                      }`}
                    >
                      Add Backup Collateral
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Rule Evaluation Box */}
              {selectedLoan && ruleEvaluation && (
                <div
                  className={`rounded-xl border p-4 text-xs ${
                    ruleEvaluation.triggered
                      ? "border-[#F0A93B]/45 bg-[#F0A93B]/10"
                      : "border-[#2CC49B]/35 bg-[#2CC49B]/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--bone)]">
                      Live Rule Check: {selectedLoan.collateralSymbol} / {selectedLoan.loanSymbol}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        ruleEvaluation.triggered
                          ? "bg-[#F0A93B]/20 text-[#F0A93B]"
                          : "bg-[#2CC49B]/20 text-[#2CC49B]"
                      }`}
                    >
                      {ruleEvaluation.triggered ? "RULE TRIGGERED" : "HEALTHY"}
                    </span>
                  </div>
                  {ruleEvaluation.triggered ? (
                    <ul className="mt-2 space-y-1 text-[var(--bone-2)]">
                      {ruleEvaluation.reasons.map((r) => (
                        <li key={r}>• {r}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-[var(--bone-2)]">
                      Current safety buffer ({selectedLoan.safetyBufferPct?.toFixed(1) ?? "N/A"}%) is above your {triggerPct}% trigger.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Right: Real Morpho Blue Transaction Builder (viem) */}
            <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-4 sm:p-5 lg:col-span-6 flex flex-col justify-between space-y-4">
              {!selectedLoan || !computedAction ? (
                <div className="flex flex-1 flex-col items-center justify-center py-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[var(--bone)]">
                    No live Morpho loan selected
                  </p>
                  <p className="max-w-sm text-xs text-[var(--bone-2)]">
                    Inspect a Robinhood Chain wallet with an active Morpho stock-token loan to build real, verified Morpho Blue repay() or supplyCollateral() calldata and run an on-chain eth_call simulation.
                  </p>
                  <button
                    type="button"
                    onClick={handleInspectPublicBorrower}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--pine-lit)]/40 bg-[var(--pine-lit)]/12 px-3.5 py-2 text-xs font-semibold text-[var(--pine-lit)] hover:bg-[var(--pine-lit)]/20 transition-colors"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>Load live public borrower</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--bone)]">
                      Real Morpho Blue Builder ({selectedLoan.collateralSymbol}/{selectedLoan.loanSymbol})
                    </span>
                    <span className="font-mono text-[11px] text-[#2CC49B]">
                      Verified Market {selectedLoan.marketId.slice(0, 10)}...
                    </span>
                  </div>

                  {/* Amount to repay / add */}
                  <div className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--bone-muted)]">
                        Needed to reach {restorePct}% buffer:
                      </span>
                      <span className="font-mono font-semibold text-[var(--bone)] tabular-nums">
                        {Number(computedAction.recommendedFormatted).toLocaleString(undefined, {
                          maximumFractionDigits: 4,
                        })}{" "}
                        {computedAction.activeSymbol}
                      </span>
                    </div>
                    <div>
                      <label
                        htmlFor="custom-amount"
                        className="block font-mono text-[10px] text-[var(--bone-muted)] mb-1"
                      >
                        Override {actionMode === "repay" ? "repay" : "collateral"} amount ({computedAction.activeSymbol})
                      </label>
                      <input
                        id="custom-amount"
                        type="text"
                        value={customAmountInput}
                        onChange={(e) => setCustomAmountInput(e.target.value)}
                        placeholder={
                          computedAction.recommendedRaw > 0n
                            ? Number(computedAction.recommendedFormatted).toFixed(4)
                            : actionMode === "repay"
                              ? "e.g. 100"
                              : "e.g. 1"
                        }
                        className="w-full rounded-lg border border-[var(--obs-line)] bg-[var(--obs-0)] px-3 py-1.5 font-mono text-xs text-[var(--bone)] placeholder-[var(--bone-muted)] focus:border-[var(--pine-lit)] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Real Market Params Summary */}
                  <div className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-2.5 font-mono text-[10px] text-[var(--bone-2)] space-y-1">
                    <div>Loan token: {selectedLoan.marketParams?.loanToken}</div>
                    <div>Collateral: {selectedLoan.marketParams?.collateralToken}</div>
                    <div>Oracle: {selectedLoan.marketParams?.oracle}</div>
                    <div>IRM: {selectedLoan.marketParams?.irm}</div>
                  </div>

                  {/* Prepared real calldata */}
                  <div>
                    <div className="font-mono text-[11px] text-[var(--bone-muted)] mb-1">
                      Prepared Morpho Blue {actionMode === "repay" ? "repay()" : "supplyCollateral()"} calldata
                    </div>
                    <div className="max-h-20 overflow-y-auto break-all rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-2.5 font-mono text-[10px] text-[#2CC49B]">
                      {computedAction.actionCalldata || "Enter a positive amount above to build calldata."}
                    </div>
                  </div>

                  {/* Simulation & Direct Signing Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={simLoading || computedAction.amountRaw <= 0n}
                      onClick={handleSimulateProtection}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-2)] px-3 py-2.5 text-xs font-semibold text-[var(--bone)] hover:border-[var(--bone-muted)] disabled:opacity-50 transition-colors"
                    >
                      <Activity className="h-3.5 w-3.5 text-[#2CC49B]" />
                      <span>{simLoading ? "Simulating..." : "Simulate (eth_call)"}</span>
                    </button>

                    {computedAction.approveCalldata && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSendTx(
                            computedAction.activeToken,
                            computedAction.approveCalldata!,
                            `ERC-20 approve(${computedAction.activeSymbol})`
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F0A93B]/40 bg-[#F0A93B]/12 px-3 py-2.5 text-xs font-semibold text-[#F0A93B] hover:bg-[#F0A93B]/20 transition-colors"
                      >
                        <span>1. Approve {computedAction.activeSymbol}</span>
                      </button>
                    )}

                    {computedAction.actionCalldata && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSendTx(
                            MORPHO_ADDRESS,
                            computedAction.actionCalldata!,
                            actionMode === "repay" ? "Morpho repay()" : "Morpho supplyCollateral()"
                          )
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--pine-lit)] px-3 py-2.5 text-xs font-semibold text-[var(--obs-0)] hover:bg-[#3ad8ac] transition-colors"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>2. Sign {actionMode === "repay" ? "Repay" : "Supply"}</span>
                      </button>
                    )}
                  </div>

                  {/* Live eth_call simulation result */}
                  {simError && (
                    <div className="rounded-lg border border-[#F25F57]/40 bg-[#F25F57]/12 p-2.5 font-mono text-[11px] text-[#F25F57]">
                      {simError}
                    </div>
                  )}
                  {simResult && (
                    <div className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-3 font-mono text-[11px] space-y-1">
                      {simResult.overall && (
                        <div
                          className={
                            "rounded-md border px-2.5 py-2 font-sans text-xs font-semibold " +
                            (simResult.overall === "ready_to_sign"
                              ? "border-[#2CC49B]/40 bg-[#2CC49B]/10 text-[#2CC49B]"
                              : "border-[#F0A93B]/40 bg-[#F0A93B]/10 text-[#F0A93B]")
                          }
                        >
                          {simResult.overall === "ready_to_sign" && "Ready: step 2 would succeed now. Sign the action."}
                          {simResult.overall === "approve_first_then_sign" &&
                            "Step 1 first: sign Approve. The simulation shows the action would succeed right after the approval."}
                          {simResult.overall === "insufficient_balance" &&
                            "The signing wallet does not hold enough " + simResult.tokenSymbol + " for this amount."}
                          {simResult.overall === "would_revert" &&
                            "The action would revert even after approval. See the reason below."}
                        </div>
                      )}
                      {simResult.needsApproval && simResult.afterApprovalStatus && (
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--bone-muted)]">After approval (read-only state override):</span>
                          <span
                            className={
                              simResult.afterApprovalStatus === "would_succeed"
                                ? "text-[#2CC49B] font-semibold"
                                : "text-[#F0A93B] font-semibold"
                            }
                          >
                            {simResult.afterApprovalStatus === "would_succeed"
                              ? "WOULD SUCCEED"
                              : simResult.afterApprovalStatus === "reverted"
                                ? "REVERTED"
                                : "UNAVAILABLE"}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--bone-muted)]">eth_call simulation:</span>
                        <span
                          className={
                            simResult.ethCallStatus === "would_succeed"
                              ? "text-[#2CC49B] font-semibold"
                              : "text-[#F0A93B] font-semibold"
                          }
                        >
                          {simResult.ethCallStatus === "would_succeed"
                            ? "WOULD SUCCEED"
                            : "REVERTED (CHECK BALANCE / APPROVAL)"}
                        </span>
                      </div>
                      <div className="text-[var(--bone-2)]">
                        Wallet {simResult.tokenSymbol} balance:{" "}
                        {Number(simResult.callerBalanceFormatted).toLocaleString(undefined, {
                          maximumFractionDigits: 4,
                        })}{" "}
                        ({simResult.hasSufficientBalance ? "sufficient" : "insufficient"})
                      </div>
                      <div className="text-[var(--bone-2)]">
                        Morpho allowance:{" "}
                        {Number(simResult.callerAllowanceFormatted).toLocaleString(undefined, {
                          maximumFractionDigits: 4,
                        })}{" "}
                        ({simResult.needsApproval ? "needs ERC-20 approve first" : "approved"})
                      </div>
                      {simResult.ethCallReason && (
                        <div className="text-[#F0A93B] break-all pt-1">
                          Revert reason: {simResult.ethCallReason}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {txNotice && (
                <p className="font-mono text-xs text-[#F0A93B] break-all">{txNotice}</p>
              )}
            </div>
          </div>

          {/* Optional Self-Run Operator Authorization */}
          <div className="mt-5 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--bone)]">
                  Optional: Morpho Blue Operator Authorization (setAuthorization)
                </h3>
                <p className="mt-1 text-xs text-[var(--bone-2)]">
                  Cushion does not run a hosted funded keeper. If you run your own keeper or operator wallet, enter its address below to grant or revoke Morpho Blue permission.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAuthEnable(true)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    authEnable ? "bg-[#2CC49B]/20 text-[#2CC49B]" : "text-[var(--bone-muted)]"
                  }`}
                >
                  Authorize
                </button>
                <button
                  type="button"
                  onClick={() => setAuthEnable(false)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                    !authEnable ? "bg-[#F25F57]/20 text-[#F25F57]" : "text-[var(--bone-muted)]"
                  }`}
                >
                  Revoke
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <input
                id="operator-address"
                type="text"
                value={operatorInput}
                onChange={(e) => setOperatorInput(e.target.value)}
                placeholder="Enter your own keeper or operator 0x address..."
                className="flex-1 rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] px-3 py-2 font-mono text-xs text-[var(--bone)] placeholder-[var(--bone-muted)] focus:border-[var(--pine-lit)] focus:outline-none"
              />
              <button
                type="button"
                disabled={!operatorValidation.valid || !operatorValidation.calldata}
                onClick={() =>
                  operatorValidation.calldata &&
                  handleSendTx(
                    MORPHO_ADDRESS,
                    operatorValidation.calldata,
                    `Morpho setAuthorization(${authEnable ? "true" : "false"})`
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--pine-lit)]/40 bg-[var(--pine-lit)]/12 px-4 py-2 text-xs font-semibold text-[var(--pine-lit)] hover:bg-[var(--pine-lit)]/20 disabled:opacity-40 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{authEnable ? "Sign Authorize Tx" : "Sign Revoke Tx"}</span>
              </button>
            </div>

            {operatorValidation.error && (
              <p className="mt-2 font-mono text-[11px] text-[#F25F57]">{operatorValidation.error}</p>
            )}
            {operatorValidation.calldata && (
              <div className="mt-2 break-all rounded-lg border border-[var(--obs-line)] bg-[var(--obs-1)] p-2 font-mono text-[10px] text-[#2CC49B]">
                setAuthorization({operatorInput.trim()}, {String(authEnable)}): {operatorValidation.calldata}
              </div>
            )}
          </div>
        </section>

        {/* Wallet Transfer History */}
        <section className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--bone)]">Wallet Transfer History</h2>
              <p className="mt-0.5 font-mono text-xs text-[var(--bone-muted)]">
                Quicknode Explorer API · Stock-token &amp; USDG transfers
              </p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                transfersData?.mode === "live"
                  ? "border-[#2CC49B]/40 bg-[#2CC49B]/12 text-[#2CC49B]"
                  : transfersData?.mode === "example"
                    ? "border-[#F0A93B]/40 bg-[#F0A93B]/12 text-[#F0A93B]"
                    : "border-[var(--obs-line)] bg-[var(--obs-0)] text-[var(--bone-muted)]"
              }`}
            >
              {transfersData?.mode === "live"
                ? "Live RPC"
                : transfersData?.mode === "example"
                  ? "Example data"
                  : "Enter wallet"}
            </span>
          </div>

          {transfersData?.mode === "idle" ? (
            <div className="mt-4 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-6 text-center text-xs text-[var(--bone-2)]">
              Connect or paste a Robinhood Chain wallet address above to view live transfers from Quicknode Explorer API.
            </div>
          ) : (transfersData?.transfers ?? []).length === 0 ? (
            <div className="mt-4 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-6 text-center text-xs text-[var(--bone-2)]">
              No recent transfers returned for this wallet.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--obs-line)] font-mono text-[11px] uppercase tracking-wider text-[var(--bone-muted)]">
                    <th className="pb-2.5 font-medium">Direction</th>
                    <th className="pb-2.5 font-medium">Asset</th>
                    <th className="pb-2.5 font-medium">Amount</th>
                    <th className="pb-2.5 font-medium">Counterparty</th>
                    <th className="pb-2.5 font-medium">Block</th>
                    <th className="pb-2.5 font-medium text-right">Tx</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--obs-line)]/70">
                  {(transfersData?.transfers ?? []).map((tx) => {
                    const isIn = tx.direction === "in";
                    const counterparty = isIn ? tx.from : tx.to;
                    return (
                      <tr key={tx.transferId} className="hover:bg-[var(--obs-2)]/40">
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                              isIn
                                ? "bg-[#2CC49B]/15 text-[#2CC49B]"
                                : "bg-[var(--obs-2)] text-[var(--bone-2)]"
                            }`}
                          >
                            {isIn ? (
                              <ArrowDownLeft className="h-3 w-3" />
                            ) : (
                              <ArrowUpRight className="h-3 w-3" />
                            )}
                            {isIn ? "In" : "Out"}
                          </span>
                        </td>
                        <td className="py-3 font-mono font-semibold text-[var(--bone)]">
                          {tx.asset.symbol || shortenHex(tx.asset.address || "ETH")}
                        </td>
                        <td className="py-3 font-mono tabular-nums text-[var(--bone)]">
                          {tx.amount.value ?? tx.amount.raw}
                        </td>
                        <td className="py-3 font-mono text-[var(--bone-2)]">
                          {shortenHex(counterparty)}
                        </td>
                        <td className="py-3 font-mono tabular-nums text-[var(--bone-muted)]">
                          {tx.block.height}
                        </td>
                        <td className="py-3 text-right">
                          <a
                            href={`${EXPLORER_URL}/tx/${tx.tx.hash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[var(--bone-2)] hover:text-[#2CC49B]"
                          >
                            <span>{shortenHex(tx.tx.hash)}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[var(--obs-line)] bg-[var(--obs-0)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="text-xs text-[var(--bone-muted)]">
            Cushion | Stock-token loan protection desk on Robinhood Chain (4663)
          </div>
          <a
            href="https://www.quicknode.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Powered by Quicknode"
            className="inline-flex flex-col items-start sm:items-end gap-1.5 group"
          >
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--bone-muted)] group-hover:text-[var(--bone-2)] transition-colors">
              POWERED BY
            </span>
            <img
              src="/quicknode-logo.svg"
              alt="Quicknode"
              width={132}
              height={21}
              className="h-[21px] w-auto opacity-95 group-hover:opacity-100 transition-opacity"
            />
          </a>
        </div>
      </footer>
    </div>
  );
}
