"use client";

import React, { useEffect, useState } from "react";
import { Stage, MaskedHeadline } from "./MotionPrimitives";

interface LiveAction {
  symbol: string;
  type: string;
  status: string;
  ratio: string;
  effectiveAtIso?: string;
}

interface LiveFeed {
  symbol: string;
  answer: string | null;
  decimals: number | null;
  status: string;
  oraclePaused: boolean | null;
}

interface LiveStockResponse {
  mode: "live" | "example";
  tokens: Array<{ symbol: string }>;
  actions: LiveAction[];
  oracleHealth: {
    sequencer: { status: string; latestBlockAgeSeconds: number | null };
    session: { name: string; mintWindowOpen?: boolean };
    feeds: LiveFeed[];
  };
}

function formatPrice(answer: string | null, decimals: number | null): string {
  if (!answer || decimals === null) return "N/A";
  const v = Number(answer) / Math.pow(10, decimals);
  return Number.isFinite(v) ? `$${v.toFixed(2)}` : "N/A";
}

function formatActionType(type: string): string {
  return type
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const PRIORITY_TICKERS = ["NVDA", "AAPL", "TSLA", "SPY", "QQQ", "GOOGL", "MSFT"];

export function TelemetryBento() {
  const [data, setData] = useState<LiveStockResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/stock-tokens")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: LiveStockResponse | null) => {
        if (!cancelled && json) setData(json);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const isLive = data?.mode === "live";
  const tokenCount = data?.tokens?.length ?? 0;

  const actions = (data?.actions ?? []).slice(0, 2);

  const rawFeeds = data?.oracleHealth?.feeds ?? [];
  const sortedFeeds = [...rawFeeds]
    .filter((f) => f.answer !== null)
    .sort((a, b) => {
      const aPaused = a.status === "PAUSED" || a.oraclePaused ? 0 : 1;
      const bPaused = b.status === "PAUSED" || b.oraclePaused ? 0 : 1;
      if (aPaused !== bPaused) return aPaused - bPaused;
      const aIdx = PRIORITY_TICKERS.indexOf(a.symbol);
      const bIdx = PRIORITY_TICKERS.indexOf(b.symbol);
      return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    })
    .slice(0, 3);

  const sessionName = data?.oracleHealth?.session?.name ?? "LOADING";
  const mintOpen = data?.oracleHealth?.session?.mintWindowOpen;
  const seqStatus = data?.oracleHealth?.sequencer?.status ?? "LOADING";
  const blockAge = data?.oracleHealth?.sequencer?.latestBlockAgeSeconds;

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
            <span
              className={`stage-item rounded-full border px-3 py-1 font-mono text-xs font-medium ${
                isLive
                  ? "border-[#0D6B58]/35 bg-[var(--pine-soft)] text-[var(--pine)]"
                  : "border-[#C77B14]/35 bg-[var(--amber-soft)] text-[#8C5308]"
              }`}
            >
              {isLive
                ? `Live · ${tokenCount} stock tokens via Quicknode`
                : data
                  ? "Example data"
                  : "Loading live Quicknode telemetry..."}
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
                  qn_getCorporateActions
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
              {actions.length === 0 ? (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-3 text-xs text-[var(--muted)]">
                  {data ? "No corporate actions returned right now." : "Loading live corporate actions..."}
                </div>
              ) : (
                actions.map((act, idx) => (
                  <div
                    key={`${act.symbol}-${act.type}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-md bg-[var(--ink)] px-2 py-1 font-mono text-xs font-semibold text-[var(--bone)]">
                        {act.symbol}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[var(--ink)]">
                          {formatActionType(act.type)}
                        </div>
                        <div className="font-mono text-xs text-[var(--muted)]">
                          Ratio {act.ratio}x{act.effectiveAtIso ? ` · ${act.effectiveAtIso.slice(0, 10)}` : ""}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                        act.status === "SCHEDULED"
                          ? "border-[#C77B14]/35 bg-[var(--amber-soft)] text-[#8C5308]"
                          : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)]"
                      }`}
                    >
                      {act.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Card 2: Chainlink Oracle Monitor (5 cols) */}
          <div className="stage-item rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                  02 · Chainlink Oracle Monitor
                </span>
                <span className="rounded-full bg-[var(--subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-2)]">
                  qn_getOracleHealth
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
              {sortedFeeds.length === 0 ? (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-3 text-xs text-[var(--muted)]">
                  {data ? "No priced equity feeds returned." : "Loading live Chainlink feeds..."}
                </div>
              ) : (
                sortedFeeds.map((feed) => {
                  const isPaused = feed.status === "PAUSED" || feed.oraclePaused;
                  const isOk = feed.status === "OK";
                  return (
                    <div
                      key={feed.symbol}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                        isPaused
                          ? "border-[#C8332B]/30 bg-[var(--crimson-soft)]"
                          : isOk
                            ? "border-[#0D6B58]/25 bg-[var(--pine-soft)]"
                            : "border-[#C77B14]/30 bg-[var(--amber-soft)]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[var(--ink)]">
                          {feed.symbol}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[var(--ink-2)]">
                          {formatPrice(feed.answer, feed.decimals)}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                          isPaused
                            ? "bg-[var(--crimson)] text-white"
                            : isOk
                              ? "bg-[var(--pine)] text-white"
                              : "bg-[#8C5308] text-white"
                        }`}
                      >
                        {feed.status}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Card 3: Market Session & Sequencer (5 cols) */}
          <div className="stage-item rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-7 lg:col-span-5 flex flex-col justify-between">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                03 · Equity Session &amp; Sequencer
              </span>
              <h3 className="mt-3 text-xl font-bold tracking-[-0.025em] text-[var(--ink)]">
                Weekend close &amp; sequencer context.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
                Knows when US equity markets are closed for the weekend and checks Robinhood
                Chain sequencer liveness before acting on any alert.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  US Equity Session
                </div>
                <div className="mt-1.5 font-mono text-lg font-semibold text-[#8C5308]">
                  {sessionName}
                </div>
                <div className="mt-1 text-xs text-[var(--ink-2)]">
                  {sessionName === "CLOSED"
                    ? "Weekend / closed gap watch"
                    : mintOpen
                      ? "Mint/burn window open"
                      : "Mint/burn window closed"}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Sequencer Health
                </div>
                <div className="mt-1.5 font-mono text-lg font-semibold text-[var(--pine)]">
                  {seqStatus}
                  {blockAge !== null && blockAge !== undefined ? ` · ${blockAge}s` : ""}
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
              events to a webhook receiver that decodes them and runs the protection check for the borrowers involved, alongside corporate action schedules, oracle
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
