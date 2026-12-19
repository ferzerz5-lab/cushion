"use client";

import React from "react";
import { Check, Ban } from "lucide-react";
import { Stage, MaskedHeadline } from "./MotionPrimitives";

const ALLOWED = [
  "Add backup stock-token collateral via Morpho Blue supplyCollateral()",
  "Repay USDG debt via Morpho Blue repay() to restore target buffer",
  "Revoke permission anytime in one on-chain call to Morpho Blue (0x9D53d5...)",
];

const BLOCKED = [
  "Never custodies your stock tokens in a Cushion wallet",
  "Never borrows additional USDG against your collateral",
  "Never withdraws your collateral or transfers funds to third parties",
];

export function SecurityMatrix() {
  return (
    <section
      id="security"
      data-nav-tone="dark"
      className="scroll-mt-20 bg-[var(--obs-0)] text-[var(--bone)] py-20 sm:py-28 border-y border-[var(--obs-line)]"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Stage>
          <div className="max-w-3xl">
            <p className="stage-item font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pine-lit)]">
              Non-Custodial Authorization · Morpho Blue
            </p>
            <MaskedHeadline
              as="h2"
              lines={["Permissioned to rescue.", "Blocked from everything else."]}
              className="mt-3 text-3xl font-extrabold tracking-[-0.04em] text-[var(--bone)] sm:text-5xl leading-[1.06]"
            />
            <p className="stage-item mt-4 max-w-2xl text-base leading-relaxed text-[var(--bone-2)]">
              Uses native Morpho Blue{" "}
              <code className="font-mono text-sm text-[var(--bone)]">setAuthorization</code>.
              Your stock tokens stay in Morpho, never in a Cushion wallet. Protection actions
              only add backup collateral or repay USDG debt. Cushion never borrows more or
              withdraws your funds.
            </p>
          </div>
        </Stage>

        <Stage className="mt-12 grid gap-6 lg:grid-cols-12">
          {/* Allowed vs Never Allowed Matrix */}
          <div className="stage-item grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-2xl border border-[#2CC49B]/30 bg-[var(--obs-1)] p-6">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2CC49B]">
                <Check className="h-4 w-4" />
                <span>Allowed</span>
              </div>
              <ul className="mt-5 space-y-4">
                {ALLOWED.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-[var(--bone)]">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2CC49B]/15 text-[#2CC49B]">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#F25F57]/30 bg-[var(--obs-1)] p-6">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#F25F57]">
                <Ban className="h-4 w-4" />
                <span>Never Allowed</span>
              </div>
              <ul className="mt-5 space-y-4">
                {BLOCKED.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-[var(--bone-2)]">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F25F57]/15 text-[#F25F57]">
                      <Ban className="h-3 w-3" strokeWidth={2.25} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Calldata preview block */}
          <div className="stage-item rounded-2xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-6 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[var(--obs-line)] pb-3">
                <span className="font-mono text-xs font-semibold text-[var(--bone)]">
                  Morpho Blue Calldata (viem)
                </span>
                <span className="font-mono text-[11px] text-[var(--bone-muted)]">
                  Chain 4663
                </span>
              </div>

              <div className="mt-4">
                <div className="font-mono text-[11px] text-[var(--bone-muted)]">
                  Target Morpho Blue contract
                </div>
                <div className="mt-1 rounded-lg border border-[var(--obs-line)] bg-[var(--obs-0)] px-3 py-2 font-mono text-xs text-[var(--bone)] break-all">
                  0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010
                </div>
              </div>

              <div className="mt-4">
                <div className="font-mono text-[11px] text-[var(--bone-muted)]">
                  setAuthorization(operator, true) · Preview
                </div>
                <div className="mt-1 rounded-lg border border-[var(--obs-line)] bg-[var(--obs-0)] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[#2CC49B] break-all">
                  0xeecea0000000000000000000000000009d53d5e3bd5e8d4cbfa6db1ca238aea02e6510100000000000000000000000000000000000000000000000000000000000000001
                </div>
              </div>
            </div>

            <p className="mt-5 border-t border-[var(--obs-line)] pt-3.5 text-xs leading-relaxed text-[var(--bone-muted)]">
              Turn off permission in one on-chain call to Morpho Blue (0x9D53d5...).
              Revoke anytime directly from your wallet.
            </p>
          </div>
        </Stage>
      </div>
    </section>
  );
}
