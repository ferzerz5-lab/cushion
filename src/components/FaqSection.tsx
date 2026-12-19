"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { Stage, MaskedHeadline } from "./MotionPrimitives";

const FAQ_ITEMS = [
  {
    q: "What triggers auto-protect and what are the default thresholds?",
    a: "By default, Cushion arms a rule when your loan's safety buffer (LLTV minus current LTV) drops below 12%, and targets restoring the safety buffer back to 28%. You can adjust the trigger between 6% and 25%, set the restore target up to 40%, and choose between Repay USDG Debt or Add Backup Collateral.",
  },
  {
    q: "How does Morpho Blue setAuthorization keep my tokens non-custodial?",
    a: "Uses native Morpho Blue setAuthorization. Your stock tokens stay in Morpho, never in a Cushion wallet. Protection actions only add backup collateral or repay USDG debt. Cushion never borrows more or withdraws your funds. Turn off permission in one on-chain call to Morpho Blue (0x9D53d5...).",
  },
  {
    q: "Why are stock splits and weekend market closes risky for stock-token loans?",
    a: "During a scheduled corporate action such as a 4-for-1 NVDA split, Chainlink equity price feeds can enter a PAUSED state while multipliers update. When US equity markets reopen after a split or weekend close, a sudden price gap can compress a loan's safety buffer toward the 86.0% LLTV before a borrower reacts manually.",
  },
  {
    q: "What is live today vs. simulated in the Protection Desk?",
    a: "Status note: Cushion includes a clearly labeled simulated split replay and real Morpho calldata builder. Mainnet real-money auto-protection has not been executed yet. Panels showing Example data or Simulated replay use clearly labeled sample positions until a Quicknode Robinhood Chain endpoint and active Morpho wallet are connected.",
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 bg-[var(--canvas)] text-[var(--ink)] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Sticky left intro */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <Stage>
              <p className="stage-item font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pine)]">
                Mechanics &amp; Honest Status
              </p>
              <MaskedHeadline
                as="h2"
                lines={["How Cushion protects", "a stock-backed loan."]}
                className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl leading-[1.08]"
              />
              <p className="stage-item mt-4 text-sm leading-relaxed text-[var(--ink-2)]">
                Every threshold, contract permission, and deployment disclosure stated
                upfront before you connect a wallet.
              </p>

              <div className="stage-item mt-6 rounded-2xl border border-[#C77B14]/35 bg-[var(--amber-soft)] p-4">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8C5308]">
                  Status note
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink)]">
                  Status note: Cushion includes a clearly labeled simulated split replay and
                  real Morpho calldata builder. Mainnet real-money auto-protection has not
                  been executed yet.
                </p>
              </div>
            </Stage>
          </div>

          {/* Right one-open-at-a-time accordion */}
          <Stage className="lg:col-span-7 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIdx === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={item.q} className="stage-item py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-start justify-between gap-4 text-left"
                  >
                    <span className="text-base font-bold tracking-[-0.02em] text-[var(--ink)] sm:text-lg">
                      {item.q}
                    </span>
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]">
                      {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                  <div
                    id={panelId}
                    hidden={!isOpen}
                    className="mt-3 pr-10 text-sm leading-relaxed text-[var(--ink-2)]"
                  >
                    {item.a}
                  </div>
                </div>
              );
            })}
          </Stage>
        </div>
      </div>
    </section>
  );
}
