"use client";

import React, { useEffect, useRef, useState } from "react";
import { Stage, MaskedHeadline } from "./MotionPrimitives";

type StoryStage = {
  num: string;
  label: string;
  headline: string;
  body: string;
  bufferPct: number;
  ltvPct: number;
  lltvPct: number;
  collateralUsd: string;
  borrowedUsd: string;
  oracle: string;
  source: string;
  tone: "pine" | "amber" | "crimson";
};

const STAGES: StoryStage[] = [
  {
    num: "01",
    label: "Normal buffer · 32.0%",
    headline: "A healthy NVDA loan before corporate actions hit.",
    body: "120 NVDA stock-token shares ($16,608) back $8,968 USDG borrowed on Morpho Blue. Current LTV sits at 54.0% against an 86.0% liquidation threshold, leaving a 32.0% safety buffer.",
    bufferPct: 32.0,
    ltvPct: 54.0,
    lltvPct: 86.0,
    collateralUsd: "$16,608",
    borrowedUsd: "$8,968",
    oracle: "OK · 1.0x",
    source: "Baseline position (Example data)",
    tone: "pine",
  },
  {
    num: "02",
    label: "Split shock · 22.5%",
    headline: "Scheduled 4-for-1 split pauses the Chainlink feed.",
    body: "Quicknode's Stock Token feed flags the pending 1.0x -> 4.0x multiplier change and reports the Chainlink feed PAUSED during the corporate action window.",
    bufferPct: 22.5,
    ltvPct: 63.5,
    lltvPct: 86.0,
    collateralUsd: "$14,122",
    borrowedUsd: "$8,968",
    oracle: "PAUSED · Pending 4.0x",
    source: "Quicknode Stock Token API",
    tone: "amber",
  },
  {
    num: "03",
    label: "Trigger breached · 4.6%",
    headline: "The feed unpauses into a weekend gap and LTV spikes.",
    body: "US equity markets reopen lower after the split and weekend close. LTV jumps to 81.4%, pushing the safety buffer to 4.6%, well below the borrower's 12.0% protection trigger.",
    bufferPct: 4.6,
    ltvPct: 81.4,
    lltvPct: 86.0,
    collateralUsd: "$11,017",
    borrowedUsd: "$8,968",
    oracle: "REPRICED · 4.0x",
    source: "Quicknode Streams / Webhooks",
    tone: "crimson",
  },
  {
    num: "04",
    label: "Protected vs. Liquidation (simulated)",
    headline: "Repay $2,556 USDG to restore 27.8%, or lose collateral at 88.1%.",
    body: "In this simulation, Cushion flags the breach and prepares a Morpho repay() of $2,556 USDG for the borrower to sign, which would bring debt to $6,412 USDG and LTV back to 58.2% (27.8% buffer). If no protection is signed, post-open slippage pushes LTV to 88.1% past the 86.0% LLTV.",
    bufferPct: 27.8,
    ltvPct: 58.2,
    lltvPct: 86.0,
    collateralUsd: "$11,017",
    borrowedUsd: "$6,412",
    oracle: "OK · 4.0x (Saved)",
    source: "Morpho Blue repay() · Simulated replay",
    tone: "pine",
  },
];

export function PinnedSplitStory() {
  const [activeIdx, setActiveIdx] = useState(0);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) setActiveIdx(idx);
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );

    stepRefs.current.forEach((el) => {
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const current = STAGES[activeIdx];
  const barTone =
    current.tone === "crimson"
      ? "bg-[#F25F57]"
      : current.tone === "amber"
        ? "bg-[#F0A93B]"
        : "bg-[#2CC49B]";
  const numTone =
    current.tone === "crimson"
      ? "text-[#F25F57]"
      : current.tone === "amber"
        ? "text-[#F0A93B]"
        : "text-[#2CC49B]";

  return (
    <section
      id="split-replay"
      data-nav-tone="dark"
      className="scroll-mt-20 bg-[var(--obs-0)] text-[var(--bone)] py-20 sm:py-28 border-y border-[var(--obs-line)]"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Stage>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="stage-item font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pine-lit)]">
                Simulated Split Replay · 4 Stages
              </p>
              <MaskedHeadline
                as="h2"
                lines={["What happens when", "a stock splits."]}
                className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-[var(--bone)] sm:text-5xl leading-[1.06]"
              />
            </div>
            <p className="stage-item max-w-sm text-sm leading-relaxed text-[var(--bone-2)]">
              Stock tokens inherit US equity hours and corporate actions. Watch how a
              4-for-1 NVDA split compresses a 32.0% buffer down to 4.6% in four steps.
            </p>
          </div>
        </Stage>

        {/* Desktop pinned split layout; cleanly stacked on mobile */}
        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left narrative steps */}
          <div className="space-y-5 lg:col-span-6">
            {STAGES.map((stage, i) => {
              const isActive = i === activeIdx;
              const pillColor =
                stage.tone === "crimson"
                  ? "text-[#F25F57]"
                  : stage.tone === "amber"
                    ? "text-[#F0A93B]"
                    : "text-[#2CC49B]";
              return (
                <div
                  key={stage.num}
                  ref={(el) => {
                    stepRefs.current[i] = el;
                  }}
                  data-step-index={i}
                  onClick={() => setActiveIdx(i)}
                  className={`cursor-pointer rounded-2xl border p-6 transition-all duration-300 lg:min-h-[230px] flex flex-col justify-between ${
                    isActive
                      ? "border-[var(--pine-lit)]/55 bg-[var(--obs-1)] shadow-[0_14px_40px_rgba(0,0,0,0.35)]"
                      : "border-[var(--obs-line)] bg-[var(--obs-1)]/45 hover:border-[var(--bone-muted)]/40"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-mono text-xs font-semibold uppercase tracking-[0.12em] ${pillColor}`}>
                        {stage.num} · {stage.label}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[var(--bone-muted)]">
                        LTV {stage.ltvPct.toFixed(1)}%
                      </span>
                    </div>
                    <h3 className="mt-3 text-xl font-bold tracking-[-0.025em] text-[var(--bone)]">
                      {stage.headline}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--bone-2)]">
                      {stage.body}
                    </p>
                  </div>

                  {/* Mobile-only inline buffer readout */}
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--obs-line)] pt-3 font-mono text-xs lg:hidden">
                    <span className="text-[var(--bone-muted)]">Buffer: <strong className={pillColor}>{stage.bufferPct.toFixed(1)}%</strong></span>
                    <span className="text-[var(--bone-2)]">{stage.oracle}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right sticky clearing readout (desktop) */}
          <div className="hidden lg:block lg:col-span-6 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-7 shadow-[0_24px_64px_rgba(0,0,0,0.45)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--obs-line)] pb-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--bone-muted)]">
                    Clearing Desk Readout · Stage {current.num} / 04
                  </div>
                  <div className="mt-1 text-base font-bold text-[var(--bone)]">
                    NVDA / USDG · Morpho Blue
                  </div>
                </div>
                <span className="rounded-full border border-[#F0A93B]/35 bg-[#F0A93B]/12 px-2.5 py-0.5 font-mono text-[11px] text-[#F0A93B]">
                  Example data
                </span>
              </div>

              <div className="mt-6 flex items-baseline justify-between">
                <div>
                  <div className="font-mono text-xs text-[var(--bone-muted)]">Safety Buffer</div>
                  <div className={`mt-1 font-mono text-5xl font-semibold tabular-nums tracking-tight ${numTone}`}>
                    {current.bufferPct.toFixed(1)}%
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xs text-[var(--bone-muted)]">Current LTV / LLTV</div>
                  <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--bone)]">
                    {current.ltvPct.toFixed(1)}% / {current.lltvPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Calibrated gauge */}
              <div className="mt-6">
                <div className="relative h-5 w-full overflow-hidden rounded-full bg-[var(--obs-2)]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${barTone}`}
                    style={{ width: `${current.ltvPct}%` }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 border-l-2 border-dashed border-[#F0A93B]"
                    style={{ left: "74%" }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-0.5 bg-[#F25F57]"
                    style={{ left: "86%" }}
                  />
                </div>
                <div className="mt-2 flex justify-between font-mono text-[11px] text-[var(--bone-muted)]">
                  <span>0% LTV</span>
                  <span className="text-[#F0A93B]">74% (12% trigger)</span>
                  <span className="text-[#F25F57]">86% LLTV</span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                    Collateral
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--bone)]">
                    {current.collateralUsd}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                    Borrowed
                  </div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--bone)]">
                    {current.borrowedUsd}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--bone-muted)]">
                    Oracle
                  </div>
                  <div className="mt-1 font-mono text-xs font-semibold text-[var(--bone)]">
                    {current.oracle}
                  </div>
                </div>
              </div>

              {/* Outcome comparison box on stage 4 */}
              {activeIdx === 3 && (
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--obs-line)] pt-5">
                  <div className="rounded-xl border border-[#2CC49B]/35 bg-[#2CC49B]/10 p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#2CC49B]">
                      With protection
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--bone)]">
                      27.8% buffer
                    </div>
                    <p className="mt-1 text-xs text-[var(--bone-2)]">
                      Repaid $2,556 USDG via Morpho Blue repay()
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#F25F57]/35 bg-[#F25F57]/10 p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#F25F57]">
                      Without protection
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--bone)]">
                      88.1% LTV · Liquidated
                    </div>
                    <p className="mt-1 text-xs text-[var(--bone-2)]">
                      Crosses 86.0% LLTV; forced collateral sale
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5 flex items-center justify-between border-t border-[var(--obs-line)] pt-4 font-mono text-[11px] text-[var(--bone-muted)]">
                <span>Signal source</span>
                <span className="text-[var(--bone-2)]">{current.source}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
