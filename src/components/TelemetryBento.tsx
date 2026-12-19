"use client";

import React from "react";
import { Stage, MaskedHeadline } from "./MotionPrimitives";

export function TelemetryBento() {
  return (
    <section id="telemetry" className="scroll-mt-20 bg-[var(--canvas)] text-[var(--ink)] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Stage>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="stage-item font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pine)]">
                Telemetry &amp; Risk Signals
              </p>
              <MaskedHeadline
                as="h2"
                lines={["Every equity signal that", "moves your Morpho LTV."]}
                className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-5xl leading-[1.06]"
              />
            </div>
            <span className="stage-item rounded-full border border-[#C77B14]/35 bg-[var(--amber-soft)] px-3 py-1 font-mono text-xs font-medium text-[#8C5308]">
              Example data shown until Quicknode RPC is configured
            </span>
          </div>
        </Stage>

        {/* Asymmetric 12-col studio bento */}
        <Stage className="mt-12 grid gap-5 lg:grid-cols-12">
          {/* Card 1: Corporate Action Watch (7 cols) */}
          <div className="stage-item rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 lg:col-span-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                  01 · Corporate Action Watch
                </span>
                <span className="rounded-full bg-[var(--amber-soft)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#8C5308]">
                  Split &amp; dividend calendar
                </span>
              </div>
              <h3 className="mt-3 text-xl font-bold tracking-[-0.025em] text-[var(--ink)]">
                Catch scheduled splits before multipliers shift.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
                Tracks upcoming stock splits and dividend adjustments on Robinhood Chain
                stock tokens so your buffer is armed ahead of the corporate action window.
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-md bg-[var(--ink)] px-2 py-1 font-mono text-xs font-semibold text-[var(--bone)]">
                    NVDA
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[var(--ink)]">
                      4-for-1 Forward Split
                    </div>
                    <div className="font-mono text-xs text-[var(--muted)]">
                      Multiplier 1.0x → 4.0x · Example schedule
                    </div>
                  </div>
                </div>
                <span className="rounded-full border border-[#C77B14]/35 bg-[var(--amber-soft)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#8C5308]">
                  SCHEDULED
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="rounded-md bg-[var(--subtle)] px-2 py-1 font-mono text-xs font-semibold text-[var(--ink)]">
                    AAPL
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[var(--ink)]">
                      Cash Dividend Adjustment
                    </div>
                    <div className="font-mono text-xs text-[var(--muted)]">
                      Ratio 1.00112x · Example record
                    </div>
                  </div>
                </div>
                <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-2)]">
                  EFFECTIVE
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Chainlink Oracle Monitor (5 cols) — honestly shows PAUSED in crimson */}
          <div className="stage-item rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                  02 · Chainlink Oracle Monitor
                </span>
                <span className="rounded-full bg-[var(--subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-2)]">
                  Feed freshness &amp; pauses
                </span>
              </div>
              <h3 className="mt-3 text-xl font-bold tracking-[-0.025em] text-[var(--ink)]">
                Paused feeds flagged in crimson, never green.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
                Reads feed freshness, heartbeats, and corporate-action pauses directly so you
                know when on-chain pricing is frozen before it snaps open.
              </p>
            </div>

            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between rounded-xl border border-[#C8332B]/30 bg-[var(--crimson-soft)] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[var(--ink)]">NVDA</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--ink-2)]">$138.40</span>
                </div>
                <span className="rounded-full bg-[var(--crimson)] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                  PAUSED
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#0D6B58]/25 bg-[var(--pine-soft)] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[var(--ink)]">AAPL</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--ink-2)]">$228.15</span>
                </div>
                <span className="rounded-full bg-[var(--pine)] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                  OK · LIVE
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#C77B14]/30 bg-[var(--amber-soft)] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[var(--ink)]">TSLA</span>
                  <span className="font-mono text-xs tabular-nums text-[var(--ink-2)]">$312.60</span>
                </div>
                <span className="rounded-full border border-[#C77B14]/40 bg-white/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C5308]">
                  MARKET_CLOSED
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: US Equity Session & Sequencer Health (5 cols) */}
          <div className="stage-item rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 lg:col-span-5 flex flex-col justify-between">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                03 · Equity Hours &amp; Sequencer
              </span>
              <h3 className="mt-3 text-xl font-bold tracking-[-0.025em] text-[var(--ink)]">
                Weekend gap &amp; chain 4663 heartbeat.
              </h3>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  US Equity Session
                </div>
                <div className="mt-1.5 font-mono text-lg font-semibold text-[#8C5308]">
                  CLOSED
                </div>
                <div className="mt-1 text-xs text-[var(--ink-2)]">
                  Weekend / closed gap watch
                </div>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Sequencer Health
                </div>
                <div className="mt-1.5 font-mono text-lg font-semibold text-[var(--pine)]">
                  UP · 1s
                </div>
                <div className="mt-1 text-xs text-[var(--ink-2)]">
                  Robinhood Chain (4663)
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Serverless Infrastructure & Quicknode Attribution (7 cols) */}
          <div className="stage-item rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-0)] p-6 sm:p-7 text-[var(--bone)] lg:col-span-7 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="max-w-sm">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--pine-lit)]">
                  04 · Serverless Architecture
                </span>
                <h3 className="mt-3 text-xl font-bold tracking-[-0.025em] text-[var(--bone)]">
                  One Quicknode stack, zero paid background server.
                </h3>
              </div>

              <a
                href="https://www.quicknode.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Powered by Quicknode"
                className="inline-flex shrink-0 flex-col items-end gap-1.5 rounded-xl border border-[var(--obs-line)] bg-[var(--obs-1)] px-3.5 py-2.5 transition-colors hover:border-[var(--bone-muted)]/60"
              >
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--bone-muted)]">
                  POWERED BY
                </span>
                <img
                  src="/quicknode-logo.svg"
                  alt="Quicknode"
                  width={118}
                  height={19}
                  className="h-[19px] w-auto"
                />
              </a>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[var(--bone-2)]">
              Built as a 100% serverless Next.js app on Vercel Hobby and Quicknode Build
              plan with no paid background server. Streams Morpho Blue and stock-token
              events straight to webhook alerts alongside corporate action schedules, oracle
              pause checks, and borrower transfer history.
            </p>

            <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px] text-[var(--bone-2)]">
              <span className="rounded-md border border-[var(--obs-line)] bg-[var(--obs-1)] px-2.5 py-1">
                Stock-token registry
              </span>
              <span className="rounded-md border border-[var(--obs-line)] bg-[var(--obs-1)] px-2.5 py-1">
                Corporate action watch
              </span>
              <span className="rounded-md border border-[var(--obs-line)] bg-[var(--obs-1)] px-2.5 py-1">
                Oracle pause monitor
              </span>
              <span className="rounded-md border border-[var(--obs-line)] bg-[var(--obs-1)] px-2.5 py-1">
                Wallet transfer ledger
              </span>
            </div>
          </div>
        </Stage>
      </div>
    </section>
  );
}
