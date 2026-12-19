import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  Lock,
  Play,
  Radio,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { Header } from "@/components/Header";
import { QuicknodeCredit } from "@/components/QuicknodeCredit";
import { MORPHO_BLUE_ADDRESS } from "@/lib/chain";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#090C10]">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-800/80">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-[#11161D] px-3 py-1 text-xs font-medium text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Robinhood Chain Mainnet (4663) | Morpho Blue
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl leading-[1.12]">
                Protect stock-token loans before splits and market gaps hit.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
                Cushion watches your Morpho loans backed by Robinhood Chain stock tokens for upcoming stock splits, paused Chainlink price feeds, and weekend price gaps. Get warned early, and let non-custodial rules add backup collateral or repay debt before liquidation.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/app"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  Open Protection Desk
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/app?mode=replay"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#11161D] px-5 py-3 text-sm font-semibold text-white hover:border-slate-600 hover:bg-slate-800 transition-colors"
                >
                  <Play className="h-4 w-4 text-amber-400" />
                  Run Stock Split Replay
                </Link>
              </div>
            </div>

            {/* Institutional Safety Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-slate-800 bg-[#11161D] p-5 shadow-2xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-white">
                    NVDA / USDG Morpho Loan
                  </span>
                  <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Example data
                  </span>
                </div>

                <div className="mt-4 rounded-lg border border-slate-800 bg-[#0B0F14] p-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-400">Safety buffer</span>
                    <span className="text-2xl font-bold tabular-nums text-emerald-400">
                      32.0%
                    </span>
                  </div>
                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full w-[71%] rounded-full bg-emerald-500" />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-slate-500">Current LTV</div>
                      <div className="font-semibold tabular-nums text-white">54.0%</div>
                    </div>
                    <div>
                      <div className="text-slate-500">LLTV</div>
                      <div className="font-semibold tabular-nums text-slate-200">86.0%</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Trigger</div>
                      <div className="font-semibold tabular-nums text-amber-300">&lt; 12.0%</div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-md border border-slate-800 bg-[#0B0F14] px-3 py-2">
                    <span className="text-slate-400">Corporate action watch</span>
                    <span className="font-medium text-amber-300">4-for-1 split scheduled</span>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-slate-800 bg-[#0B0F14] px-3 py-2">
                    <span className="text-slate-400">Chainlink feed status</span>
                    <span className="font-medium text-emerald-300">Monitored via Quicknode</span>
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-slate-800 bg-[#0B0F14] px-3 py-2">
                    <span className="text-slate-400">Auto-protect rule</span>
                    <span className="font-medium text-white">Repay USDG to 28% buffer</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Quicknode Architecture Breakdown */}
        <section className="border-b border-slate-800/80 py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                How Quicknode powers Cushion
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Three Quicknode products, one safety desk.
              </h2>
              <p className="mt-2 text-sm text-slate-400 sm:text-base">
                Instead of stitching together stock calendars, Chainlink feed monitors, and custom indexers, Cushion reads everything directly from Quicknode on Robinhood Chain.
              </p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-[#11161D] p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <Activity className="h-4.5 w-4.5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">
                  1. Quicknode Stock Token API
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Calls <code className="font-mono text-xs text-slate-200">qn_getStockTokens</code>,{" "}
                  <code className="font-mono text-xs text-slate-200">qn_getCorporateActions</code>, and{" "}
                  <code className="font-mono text-xs text-slate-200">qn_getOracleHealth</code> to catch scheduled stock splits, paused feeds, and closed US market sessions.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#11161D] p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
                  <Radio className="h-4.5 w-4.5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">
                  2. Quicknode Streams / Webhooks
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Pushes matching Morpho Blue and stock-token events straight to{" "}
                  <code className="font-mono text-xs text-slate-200">/api/webhooks/quicknode</code> so alerts and rules react immediately with no paid always-on server.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#11161D] p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
                  <Database className="h-4.5 w-4.5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">
                  3. Quicknode Explorer API
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Calls <code className="font-mono text-xs text-slate-200">qn_getAssetTransfers</code> to display a borrower&apos;s stock-token and USDG transfer history in one JSON-RPC request.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Safety & Architecture Strip */}
        <section className="py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="rounded-xl border border-slate-800 bg-[#11161D] p-6 sm:p-8">
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Non-custodial</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Uses native Morpho Blue <code className="font-mono text-slate-300">setAuthorization</code>. Your stock tokens stay in Morpho, never in a Cushion wallet.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Debt reduction only</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Protection actions only add backup collateral or repay USDG debt. Cushion never borrows more or withdraws your funds.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Sliders className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Revoke anytime</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Turn off permission in one on-chain call to Morpho Blue (<code className="font-mono text-slate-300">{MORPHO_BLUE_ADDRESS.slice(0, 8)}...</code>).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-semibold text-white">Serverless architecture</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      Built as a 100% serverless Next.js app on Vercel Hobby and Quicknode Build plan with no paid background server.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 border-t border-slate-800 pt-5 text-xs text-slate-400">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  Status note: Cushion includes a clearly labeled simulated split replay and real Morpho calldata builder. Mainnet real-money auto-protection has not been executed yet.
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#090C10]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="text-sm font-semibold text-white">Cushion</div>
            <p className="mt-1 text-xs text-slate-400">
              Stock-token loan protection desk for Morpho borrowers on Robinhood Chain (4663).
            </p>
          </div>
          <QuicknodeCredit align="right" />
        </div>
      </footer>
    </div>
  );
}
