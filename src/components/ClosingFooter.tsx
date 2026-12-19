"use client";

import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { CushionWordmark } from "./BrandMark";
import { Stage, MaskedHeadline, ArrowDiscButton } from "./MotionPrimitives";

export function ClosingFooter() {
  return (
    <footer
      data-nav-tone="dark"
      className="bg-[var(--obs-0)] text-[var(--bone)] pt-20 sm:pt-28 overflow-x-clip border-t border-[var(--obs-line)]"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Stage>
          <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="stage-item font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pine-lit)]">
                Robinhood Chain (4663) · Morpho Blue
              </p>
              <MaskedHeadline
                as="h2"
                lines={["Keep the buffer open."]}
                className="mt-3 text-4xl font-extrabold tracking-[-0.045em] text-[var(--bone)] sm:text-6xl leading-[1.04]"
              />
              <p className="stage-item mt-4 max-w-xl text-base leading-relaxed text-[var(--bone-2)]">
                Inspect a Robinhood Chain wallet, configure your 12% trigger and 28% restore
                target, or step through the simulated NVDA 4-for-1 split replay.
              </p>
            </div>

            <div className="stage-item flex flex-wrap items-center gap-3">
              <ArrowDiscButton href="/app" variant="bone">
                Open Protection Desk
              </ArrowDiscButton>
              <Link
                href="/app?mode=replay"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--obs-line)] bg-[var(--obs-1)] px-5 py-3 text-sm font-semibold text-[var(--bone)] transition-colors hover:border-[var(--bone-muted)]"
              >
                <Play className="h-3.5 w-3.5 text-[var(--amber-lit)] fill-current" />
                <span>Run Split Replay</span>
              </Link>
            </div>
          </div>
        </Stage>

        {/* Verbatim disclosure + Quicknode attribution */}
        <div className="mt-16 flex flex-col gap-6 border-t border-[var(--obs-line)] py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <div className="text-sm font-semibold text-[var(--bone)]">
              Cushion: Stock-token loan protection desk for Morpho borrowers on Robinhood Chain (4663).
            </div>
            <p className="text-xs leading-relaxed text-[var(--bone-muted)]">
              Status note: Cushion includes a clearly labeled simulated split replay and
              real Morpho calldata builder. Mainnet real-money auto-protection has not been
              executed yet.
            </p>
          </div>

          <a
            href="https://www.quicknode.com"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Powered by Quicknode"
            className="inline-flex shrink-0 flex-col items-start sm:items-end gap-1.5 group"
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
      </div>

      {/* Edge-to-edge oversized outlined wordmark */}
      <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-6 select-none opacity-95">
        <CushionWordmark tone="dark" className="w-full h-auto" />
      </div>
    </footer>
  );
}
