"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { Stage, MaskedHeadline } from "./MotionPrimitives";

const FAQ_ITEMS = [
  {
    q: "How do the protection rules and transaction builder work?",
    a: "You set a safety buffer trigger (default 12% between current LTV and LLTV), a restore target (default 28%), and whether to Repay Debt or Add Backup Collateral. Cushion checks your live Morpho stock-token loan, computes the exact token amount needed to hit your target buffer, simulates the transaction with eth_call on Robinhood Chain, and prepares real Morpho Blue calldata for you to sign directly from your wallet.",
  },
  {
    q: "What does Cushion do automatically?",
    a: "While the Protection Desk is open, the Automatic Protection Monitor re-reads your live Morpho stock-token loans every 15 to 60 seconds through Quicknode. It checks your buffer, split, and paused-feed rules, and when a rule triggers it calculates the repay or collateral amount needed to reach your restore target, builds the real Morpho Blue transactions, and simulates them with read-only eth_call, including the state right after the ERC-20 approval. The same check is available at GET /api/protection/check, and the Quicknode Streams webhook receiver runs it for borrowers named in incoming Morpho events. Sending the prepared transaction needs the borrower's wallet signature, the repay or collateral tokens, and ETH for gas.",
  },
  {
    q: "How does Morpho Blue setAuthorization keep my tokens non-custodial?",
    a: "Your stock tokens stay in Morpho Blue (0x9D53d5...), never in a Cushion wallet. You can sign repay() or supplyCollateral() directly yourself with no extra permission. If you run your own keeper or operator wallet, you can optionally grant or revoke its Morpho Blue setAuthorization permission in one on-chain transaction.",
  },
  {
    q: "Why are stock splits and weekend market closes risky for stock-token loans?",
    a: "During a scheduled corporate action such as a stock split, Chainlink equity price feeds can enter a PAUSED state while multipliers update. When US equity markets reopen after a split or weekend close, a sudden price gap can compress a loan's safety buffer toward its LLTV before a borrower notices.",
  },
  {
    q: "What is live today vs. simulated in the Protection Desk?",
    a: "The Protection Desk reads live Robinhood Chain data through Quicknode: 215 stock tokens, corporate actions, oracle health, live Morpho stock-token loans across 236 verified markets for any wallet you inspect, automatic rule monitoring, real transaction simulation, and wallet transfer history. The stock split replay is a walkthrough and stays labeled Simulated replay and Example data.",
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 bg-[var(--canvas)] text-[var(--ink)] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <Stage>
              <p className="stage-item font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pine)]">
                Mechanics &amp; Safety
              </p>
              <MaskedHeadline
                as="h2"
                lines={["How Cushion protects", "a stock-backed loan."]}
                className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl leading-[1.08]"
              />
              <p className="stage-item mt-4 text-sm leading-relaxed text-[var(--ink-2)]">
                Every threshold and contract permission explained before you connect a
                wallet.
              </p>
            </Stage>
          </div>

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
