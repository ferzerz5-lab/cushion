import Link from "next/link";
import { CushionLockup } from "@/components/BrandMark";
import { ArrowDiscButton } from "@/components/MotionPrimitives";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] clearing-grid flex flex-col justify-between px-5 py-8 sm:px-8">
      <header className="mx-auto w-full max-w-6xl">
        <Link
          href="/"
          aria-label="Cushion home"
          className="inline-flex items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 shadow-sm"
        >
          <CushionLockup tone="light" size="sm" />
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col items-start py-16 sm:py-24">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--pine)]">
          Route not found · Robinhood Chain (4663)
        </span>
        <div
          aria-hidden="true"
          className="mt-2 select-none font-mono text-[clamp(5.5rem,18vw,11rem)] font-semibold leading-none tracking-[-0.06em] text-[var(--line)]"
        >
          404
        </div>
        <h1 className="-mt-4 text-3xl font-extrabold tracking-[-0.04em] text-[var(--ink)] sm:text-5xl">
          This desk route does not exist.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ink-2)]">
          Return to the Cushion overview or open the Protection Desk directly to inspect
          Morpho stock-token positions and run the simulated NVDA split replay.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <ArrowDiscButton href="/app" variant="ink">
            Open Protection Desk
          </ArrowDiscButton>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
          >
            Back to Overview
          </Link>
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)]">
        <span>Cushion · Stock-token loan protection desk</span>
        <span className="font-mono">HTTP 404</span>
      </footer>
    </div>
  );
}
