"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, ShieldCheck, ShieldOff } from "lucide-react";

type ReplayStep = {
  id: number;
  tag: string;
  title: string;
  detail: string;
  ltvPct: number;
  lltvPct: number;
  bufferPct: number;
  borrowedUsd: number;
  oracleStatus: "OK" | "PAUSED" | "REPRICED";
  multiplier: string;
  tone: "pine" | "amber" | "crimson";
};

const BASE_STEPS: ReplayStep[] = [
  {
    id: 0,
    tag: "01 · Healthy Loan",
    title: "NVDA / USDG loan sits comfortably above the trigger",
    detail: "120 NVDA stock-token shares ($16,608) backing $8,968 USDG borrowed.",
    ltvPct: 54.0,
    lltvPct: 86.0,
    bufferPct: 32.0,
    borrowedUsd: 8968,
    oracleStatus: "OK",
    multiplier: "1.0x",
    tone: "pine",
  },
  {
    id: 1,
    tag: "02 · Split Detected",
    title: "4-for-1 NVDA split scheduled; Chainlink feed PAUSED",
    detail: "Corporate action window opens with pending 4.0x multiplier.",
    ltvPct: 63.5,
    lltvPct: 86.0,
    bufferPct: 22.5,
    borrowedUsd: 8968,
    oracleStatus: "PAUSED",
    multiplier: "Pending 4.0x",
    tone: "amber",
  },
  {
    id: 2,
    tag: "03 · Trigger Breached",
    title: "Feed unpauses into post-split gap; buffer drops to 4.6%",
    detail: "LTV spikes to 81.4%, crossing below the 12.0% protection trigger.",
    ltvPct: 81.4,
    lltvPct: 86.0,
    bufferPct: 4.6,
    borrowedUsd: 8968,
    oracleStatus: "REPRICED",
    multiplier: "4.0x",
    tone: "crimson",
  },
];

const RESCUED_STEP: ReplayStep = {
  id: 3,
  tag: "04 · Simulated Protection",
  title: "Simulated: borrower signs a $2,556 USDG Morpho repay, loan saved",
  detail: "In this simulation, repaying $2,556 USDG drops LTV from 81.4% to 58.2% and restores the buffer to 27.8%.",
  ltvPct: 58.2,
  lltvPct: 86.0,
  bufferPct: 27.8,
  borrowedUsd: 6412,
  oracleStatus: "OK",
  multiplier: "4.0x",
  tone: "pine",
};

const LIQUIDATED_STEP: ReplayStep = {
  id: 3,
  tag: "04 · Liquidated",
  title: "Without protection, LTV crosses 86.0% LLTV",
  detail: "Post-open slippage pushes LTV to 88.1%, triggering forced collateral sale.",
  ltvPct: 88.1,
  lltvPct: 86.0,
  bufferPct: 0.0,
  borrowedUsd: 8968,
  oracleStatus: "REPRICED",
  multiplier: "4.0x",
  tone: "crimson",
};

export function HeroSplitDesk() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoProtect, setAutoProtect] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [runSeed, setRunSeed] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setStepIndex(3);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setStepIndex(3);
      return;
    }
    if (!inView) return;

    setStepIndex(0);
    const t1 = window.setTimeout(() => setStepIndex(1), 1600);
    const t2 = window.setTimeout(() => setStepIndex(2), 3600);
    const t3 = window.setTimeout(() => setStepIndex(3), 5800);
    const tLoop = window.setTimeout(() => setRunSeed((s) => s + 1), 9800);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tLoop);
    };
  }, [autoProtect, inView, reducedMotion, runSeed]);

  const steps = [...BASE_STEPS, autoProtect ? RESCUED_STEP : LIQUIDATED_STEP];
  const current = steps[stepIndex];

  // LTV gauge scale: 0% to 100%, with 74% (86% - 12% trigger) and 86% (LLTV) markers
  const ltvWidth = Math.min(100, Math.max(8, current.ltvPct));
  const triggerPos = 74; // 86% LLTV - 12% buffer trigger = 74% LTV
  const lltvPos = 86;

  const toneBadge =
    current.tone === "crimson"
      ? "border-[#F25F57]/40 bg-[#F25F57]/15 text-[#F25F57]"
      : current.tone === "amber"
        ? "border-[#F0A93B]/40 bg-[#F0A93B]/15 text-[#F0A93B]"
        : "border-[#2CC49B]/40 bg-[#2CC49B]/15 text-[#2CC49B]";

  const barFill =
    current.tone === "crimson"
      ? "bg-[#F25F57]"
      : current.tone === "amber"
        ? "bg-[#F0A93B]"
        : "bg-[#2CC49B]";

  const bufferColor =
    current.tone === "crimson"
      ? "text-[#F25F57]"
      : current.tone === "amber"
        ? "text-[#F0A93B]"
        : "text-[#2CC49B]";

  const oracleTone =
    current.oracleStatus === "PAUSED"
      ? "text-[#F25F57]"
      : current.oracleStatus === "REPRICED"
        ? "text-[#F0A93B]"
        : "text-[#2CC49B]";

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-5 sm:p-6 text-[var(--bone)] shadow-[0_28px_70px_rgba(18,19,22,0.18)]"
    >
      {/* Top control bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--obs-line)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-[#F0A93B]/40 bg-[#F0A93B]/12 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#F0A93B]">
            Simulated replay
          </span>
          <span className="inline-flex items-center rounded-full border border-[var(--obs-line)] bg-[var(--obs-1)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--bone-2)]">
            Example data
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoProtect((prev) => !prev);
              setRunSeed((s) => s + 1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
              autoProtect
                ? "border-[#2CC49B]/45 bg-[#2CC49B]/15 text-[#2CC49B]"
                : "border-[#F25F57]/45 bg-[#F25F57]/15 text-[#F25F57]"
            }`}
          >
            {autoProtect ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <ShieldOff className="h-3.5 w-3.5" />
            )}
            <span>Protection step: {autoProtect ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStepIndex(0);
              setRunSeed((s) => s + 1);
            }}
            aria-label="Replay split shock"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--obs-line)] bg-[var(--obs-1)] px-2.5 py-1 font-mono text-[11px] text-[var(--bone-2)] transition-colors hover:border-[var(--bone-muted)] hover:text-[var(--bone)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* Position header & live buffer readout */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--bone-muted)]">
            NVDA / USDG Morpho Loan · 4-for-1 Split
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className={`font-mono text-4xl font-semibold tabular-nums tracking-tight ${bufferColor}`}>
              {current.bufferPct.toFixed(1)}%
            </span>
            <span className="text-xs font-medium text-[var(--bone-2)]">
              safety buffer to LLTV
            </span>
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium ${toneBadge}`}
        >
          {current.tag}
        </span>
      </div>

      {/* Visual Buffer & Liquidation Gauge */}
      <div className="mt-5 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-4">
        <div className="flex items-center justify-between font-mono text-[11px] text-[var(--bone-muted)]">
          <span>Current LTV: <strong className="text-[var(--bone)] tabular-nums">{current.ltvPct.toFixed(1)}%</strong></span>
          <span className="text-[#F0A93B]">12% trigger (74% LTV)</span>
          <span className="text-[#F25F57]">LLTV 86.0%</span>
        </div>

        <div className="relative mt-3 h-4 w-full overflow-hidden rounded-full bg-[var(--obs-2)]">
          {/* Active LTV bar */}
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${barFill}`}
            style={{ width: `${ltvWidth}%` }}
          />
          {/* Dashed ochre 12% buffer trigger line (at 74% LTV) */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 z-10 border-l-2 border-dashed border-[#F0A93B]"
            style={{ left: `${triggerPos}%` }}
          />
          {/* Solid crimson LLTV liquidation line (at 86% LTV) */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 z-10 w-0.5 bg-[#F25F57]"
            style={{ left: `${lltvPos}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--obs-line)] pt-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
              Borrowed
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--bone)]">
              ${current.borrowedUsd.toLocaleString()} USDG
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
              Chainlink Feed
            </div>
            <div className={`mt-0.5 font-mono text-sm font-semibold ${oracleTone}`}>
              {current.oracleStatus}
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
              Multiplier
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--bone)]">
              {current.multiplier}
            </div>
          </div>
        </div>
      </div>

      {/* Active step narrative */}
      <div className="mt-4 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-1)]/70 px-4 py-3">
        <p className="text-sm font-semibold text-[var(--bone)]">{current.title}</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--bone-2)]">{current.detail}</p>
      </div>

      {/* Clickable 4-step scrubber */}
      <div className="mt-4 grid grid-cols-4 gap-1.5" role="tablist" aria-label="Replay steps">
        {steps.map((s, idx) => {
          const active = idx === stepIndex;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStepIndex(idx)}
              className={`rounded-lg border px-2 py-2 text-left transition-colors ${
                active
                  ? "border-[var(--pine-lit)]/50 bg-[var(--obs-2)] text-[var(--bone)]"
                  : "border-[var(--obs-line)] bg-transparent text-[var(--bone-muted)] hover:border-[var(--bone-muted)]/50 hover:text-[var(--bone-2)]"
              }`}
            >
              <div className="font-mono text-[10px] tabular-nums">0{idx + 1}</div>
              <div className="mt-0.5 truncate font-mono text-[11px] font-semibold tabular-nums">
                {s.bufferPct.toFixed(1)}%
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
