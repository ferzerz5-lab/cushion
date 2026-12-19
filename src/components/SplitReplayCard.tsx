"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Radio,
  Zap,
} from "lucide-react";

interface ReplayStage {
  step: number;
  label: string;
  headline: string;
  detail: string;
  ltvPct: number;
  lltvPct: number;
  bufferPct: number;
  collateralUsd: number;
  borrowedUsd: number;
  oracleStatus: "OK" | "PAUSED" | "REPRICED";
  multiplier: string;
  tone: "safe" | "watch" | "danger" | "recovered";
  sourceTag: string;
}

const STAGES_PROTECTED: ReplayStage[] = [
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
      "qn_getCorporateActions detects pending NVDA multiplier change (1.0x -> 4.0x). qn_getOracleHealth reports Chainlink feed PAUSED during the corporate action window.",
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

const STAGE_UNPROTECTED_FINAL: ReplayStage = {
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

interface SplitReplayCardProps {
  autoStart?: boolean;
}

export function SplitReplayCard({ autoStart = false }: SplitReplayCardProps) {
  const [stageIdx, setStageIdx] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [autoProtectEnabled, setAutoProtectEnabled] = useState(true);
  const timersRef = useRef<number[]>([]);

  const stages = autoProtectEnabled
    ? STAGES_PROTECTED
    : [...STAGES_PROTECTED.slice(0, 3), STAGE_UNPROTECTED_FINAL];
  const current = stages[stageIdx];

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  const runReplay = () => {
    clearTimers();
    setIsRunning(true);
    setStageIdx(0);

    const t1 = window.setTimeout(() => setStageIdx(1), 1600);
    const t2 = window.setTimeout(() => setStageIdx(2), 3600);
    const t3 = window.setTimeout(() => {
      setStageIdx(3);
      setIsRunning(false);
    }, 5800);

    timersRef.current = [t1, t2, t3];
  };

  const resetReplay = () => {
    clearTimers();
    setIsRunning(false);
    setStageIdx(0);
  };

  useEffect(() => {
    if (autoStart) {
      runReplay();
    }
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  const barColor =
    current.tone === "danger"
      ? "bg-red-500"
      : current.tone === "watch"
        ? "bg-amber-400"
        : "bg-emerald-500";

  const toneBorder =
    current.tone === "danger"
      ? "border-red-500/40"
      : current.tone === "watch"
        ? "border-amber-500/40"
        : "border-emerald-500/35";

  const bufferBarWidth = Math.max(4, Math.min(100, (current.bufferPct / 45) * 100));

  return (
    <section
      className={`rounded-xl border ${toneBorder} bg-[#11161D] p-5 sm:p-6 transition-colors duration-500`}
    >
      {/* Top Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Radio className="h-3 w-3" />
              Simulated replay
            </span>
            <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              Example data
            </span>
          </div>
          <h2 className="mt-2 text-lg font-semibold text-white sm:text-xl">
            Stock Split Shock Replay
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            A simulation of how Cushion detects a scheduled split and paused feed, flags the loan, and prepares the protection transaction for the borrower to sign before liquidation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetReplay();
              setAutoProtectEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              autoProtectEnabled
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/40 bg-red-500/10 text-red-300"
            }`}
          >
            {autoProtectEnabled ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" />
            )}
            Protection step: {autoProtectEnabled ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={runReplay}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
          >
            <Play className="h-4 w-4 fill-current" />
            {isRunning ? "Running Replay..." : "Run Split Replay"}
          </button>

          <button
            type="button"
            onClick={resetReplay}
            aria-label="Reset replay"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Live Safety Bar & Telemetry */}
      <div className="mt-5 grid gap-4 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-4 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                NVDA / USDG Morpho Position (Example)
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular-nums text-white">
                  {current.bufferPct.toFixed(1)}%
                </span>
                <span className="text-xs font-medium text-slate-400">
                  safety buffer to liquidation
                </span>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                current.tone === "danger"
                  ? "bg-red-500/15 text-red-300 border border-red-500/30"
                  : current.tone === "watch"
                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                    : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
              }`}
            >
              {current.tone === "danger" ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {current.label}
            </span>
          </div>

          {/* Animated Safety Buffer Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-[11px] font-medium text-slate-400 mb-1.5">
              <span>Danger (0%)</span>
              <span>Protection trigger (12%)</span>
              <span>Healthy (30%+)</span>
            </div>
            <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-800">
              {/* 12% trigger marker */}
              <div
                className="absolute top-0 bottom-0 z-10 w-0.5 bg-amber-300/80"
                style={{ left: `${(12 / 45) * 100}%` }}
                title="12% protection trigger"
              />
              <div
                className={`h-full rounded-full ${barColor} transition-all duration-700 ease-out`}
                style={{ width: `${bufferBarWidth}%` }}
              />
            </div>
          </div>

          {/* Key Loan Metrics */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-slate-800/90 bg-[#11161D] p-2.5">
              <div className="text-[11px] text-slate-400">Current LTV</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                {current.ltvPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-md border border-slate-800/90 bg-[#11161D] p-2.5">
              <div className="text-[11px] text-slate-400">Liquidation LTV</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums text-slate-200">
                {current.lltvPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-md border border-slate-800/90 bg-[#11161D] p-2.5">
              <div className="text-[11px] text-slate-400">Borrowed</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums text-white">
                ${current.borrowedUsd.toLocaleString()}
              </div>
            </div>
            <div className="rounded-md border border-slate-800/90 bg-[#11161D] p-2.5">
              <div className="text-[11px] text-slate-400">Oracle / Split</div>
              <div className="mt-0.5 text-sm font-semibold tabular-nums text-slate-200">
                {current.oracleStatus} ({current.multiplier})
              </div>
            </div>
          </div>

          {/* Current Event Callout */}
          <div className="mt-4 rounded-md border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white">
                {current.headline}
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {current.sourceTag}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {current.detail}
            </p>
          </div>
        </div>

        {/* Step Log */}
        <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Execution Timeline
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Zap className="h-3 w-3 text-emerald-400" />
              Click any step
            </span>
          </div>

          <ol className="mt-3 space-y-2.5">
            {stages.map((s, idx) => {
              const active = idx === stageIdx;
              const done = idx < stageIdx;
              return (
                <li key={s.step}>
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      setIsRunning(false);
                      setStageIdx(idx);
                    }}
                    className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                      active
                        ? "border-slate-600 bg-slate-800/80"
                        : done
                          ? "border-slate-800 bg-slate-900/50 opacity-85 hover:opacity-100"
                          : "border-slate-800/60 bg-transparent opacity-60 hover:opacity-90"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        {s.label}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        LTV {s.ltvPct.toFixed(1)}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400 line-clamp-2">
                      {s.headline}
                    </p>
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
