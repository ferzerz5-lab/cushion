"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Activity } from "lucide-react";

export function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090C10]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-4.5 w-4.5" />
          </span>
          <div className="flex flex-col">
            <span className="text-base font-semibold tracking-tight text-white leading-none">
              Cushion
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-slate-400 leading-none">
              Robinhood Chain (4663)
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              pathname === "/"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            Overview
          </Link>
          <Link
            href="/app"
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              pathname === "/app"
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            Protection Desk
          </Link>
          <Link
            href="/app?mode=replay"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800 transition-colors"
          >
            <Activity className="h-3.5 w-3.5 text-amber-400" />
            Split Replay
          </Link>
        </nav>
      </div>
    </header>
  );
}
