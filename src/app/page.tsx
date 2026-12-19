import Link from "next/link";
import { Play } from "lucide-react";
import { FloatingNav } from "@/components/FloatingNav";
import { Stage, MaskedHeadline, ArrowDiscButton } from "@/components/MotionPrimitives";
import { HeroSplitDesk } from "@/components/HeroSplitDesk";
import { PinnedSplitStory } from "@/components/PinnedSplitStory";
import { TelemetryBento } from "@/components/TelemetryBento";
import { SecurityMatrix } from "@/components/SecurityMatrix";
import { FaqSection } from "@/components/FaqSection";
import { ClosingFooter } from "@/components/ClosingFooter";

const MARQUEE_ITEMS = [
  "NVDA",
  "AAPL",
  "TSLA",
  "SPY",
  "USDG",
  "MORPHO BLUE",
  "CHAIN 4663",
  "12% TRIGGER",
  "28% TARGET",
  "SETAUTHORIZATION",
];

export default function HomePage() {
  return (
    <div id="top" className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <FloatingNav />

      <main>
        {/* Hero — Light Canvas with 88px architectural hairline grid */}
        <section className="clearing-grid border-b border-[var(--line)] pt-28 pb-16 sm:pt-36 sm:pb-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-10">
            <Stage immediate className="lg:col-span-6">
              <MaskedHeadline
                as="h1"
                lines={["Keep stock-backed", "loans off the", "liquidation line."]}
                className="text-[clamp(2.25rem,4.35vw,3.75rem)] font-extrabold tracking-[-0.045em] text-[var(--ink)] leading-[1.03]"
              />

              <p
                className="stage-item mt-6 max-w-xl text-base leading-relaxed text-[var(--ink-2)] sm:text-lg"
                style={{ animationDelay: "180ms" }}
              >
                Cushion watches your Morpho loans backed by Robinhood Chain stock tokens for
                upcoming stock splits, paused Chainlink price feeds, and weekend price gaps.
                Get warned early, and let non-custodial rules add backup collateral or repay
                debt before liquidation.
              </p>

              <div
                className="stage-item mt-8 flex flex-wrap items-center gap-3"
                style={{ animationDelay: "260ms" }}
              >
                <ArrowDiscButton href="/app" variant="ink">
                  Open Protection Desk
                </ArrowDiscButton>
                <Link
                  href="/app?mode=replay"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                >
                  <Play className="h-3.5 w-3.5 text-[var(--amber)] fill-current" />
                  <span>Run Split Replay</span>
                </Link>
              </div>

              <p
                className="stage-item mt-6 font-mono text-xs text-[var(--muted)]"
                style={{ animationDelay: "320ms" }}
              >
                Simulated replay &amp; real Morpho calldata · Robinhood Chain 4663
              </p>
            </Stage>

            <Stage immediate className="lg:col-span-6">
              <div className="stage-item" style={{ animationDelay: "160ms" }}>
                <HeroSplitDesk />
              </div>
            </Stage>
          </div>
        </section>

        {/* Ticker Marquee */}
        <div
          aria-label="Supported assets and parameters"
          className="marquee-shell overflow-hidden border-b border-[var(--line)] bg-[var(--subtle)] py-3.5"
        >
          <div className="marquee-track flex items-center gap-8 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-2)]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={dup === 1}>
                {MARQUEE_ITEMS.map((item) => (
                  <span key={`${dup}-${item}`} className="inline-flex items-center gap-8 whitespace-nowrap">
                    <span>{item}</span>
                    <span className="h-1 w-1 rounded-full bg-[var(--pine)]" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Pinned 4-Step Split Story (Dark Obsidian) */}
        <PinnedSplitStory />

        {/* Telemetry & Risk Bento (Light Canvas) */}
        <TelemetryBento />

        {/* Non-Custodial Security Matrix (Dark Obsidian) */}
        <SecurityMatrix />

        {/* FAQ & Honest Status (Light Canvas) */}
        <FaqSection />
      </main>

      {/* Closing Obsidian Band + Oversized Wordmark Footer */}
      <ClosingFooter />
    </div>
  );
}
