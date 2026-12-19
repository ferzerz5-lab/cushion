"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Play } from "lucide-react";
import { CushionMark, CushionWordmark } from "./BrandMark";

export function Header() {
  const pathname = usePathname();
  const isDesk = pathname === "/app";

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--obs-line)] bg-[#111214]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <CushionMark tone="dark" className="h-6 w-6 shrink-0" />
          <div className="flex flex-col">
            <CushionWordmark tone="dark" className="h-[15px] w-auto" />
            <span className="mt-0.5 font-mono text-[10px] text-[var(--bone-muted)] whitespace-nowrap leading-none">
              Chain 4663
            </span>
          </div>
        </Link>

        <nav aria-label="Protection Desk" className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            className={`rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
              !isDesk
                ? "bg-[var(--obs-2)] text-[var(--bone)]"
                : "text-[var(--bone-2)] hover:bg-[var(--obs-2)] hover:text-[var(--bone)]"
            }`}
          >
            Overview
          </Link>
          <Link
            href="/app"
            className={`rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
              isDesk
                ? "border border-[#2CC49B]/35 bg-[#2CC49B]/15 text-[var(--pine-lit)]"
                : "text-[var(--bone-2)] hover:bg-[var(--obs-2)] hover:text-[var(--bone)]"
            }`}
          >
            Desk
          </Link>
          <Link
            href="/app?mode=replay"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--obs-line)] bg-[var(--obs-1)] px-3 py-1.5 text-xs font-medium text-[var(--bone)] whitespace-nowrap transition-colors hover:border-[#F0A93B]/50 hover:bg-[var(--obs-2)]"
          >
            <Play className="h-3 w-3 text-[var(--amber-lit)] fill-current shrink-0" />
            <span>Replay</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
