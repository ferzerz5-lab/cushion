"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, Play } from "lucide-react";
import { CushionLockup } from "./BrandMark";
import { ArrowDiscButton } from "./MotionPrimitives";

const NAV_LINKS = [
  { label: "Overview", href: "#top" },
  { label: "Split Replay", href: "#split-replay" },
  { label: "Telemetry", href: "#telemetry" },
  { label: "Security", href: "#security" },
  { label: "FAQ", href: "#faq" },
];

export function FloatingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [darkTone, setDarkTone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const checkScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const probeY = 44;
      const darkSections = document.querySelectorAll<HTMLElement>('[data-nav-tone="dark"]');
      let overDark = false;
      darkSections.forEach((sec) => {
        const r = sec.getBoundingClientRect();
        if (r.top <= probeY && r.bottom >= probeY) {
          overDark = true;
        }
      });
      setDarkTone(overDark);
    };

    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const pillClasses = darkTone
    ? scrolled
      ? "bg-[#181A1E]/92 border-[#2B2F38] text-[var(--bone)] shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
      : "bg-[#181A1E]/78 border-[#2B2F38]/80 text-[var(--bone)] shadow-[0_8px_28px_rgba(0,0,0,0.3)]"
    : scrolled
      ? "bg-[#FFFFFF]/92 border-[var(--line)] text-[var(--ink)] shadow-[0_12px_34px_rgba(18,19,22,0.08)]"
      : "bg-[#F7F6F2]/80 border-[var(--line)]/90 text-[var(--ink)] shadow-[0_6px_22px_rgba(18,19,22,0.04)]";

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4 pointer-events-none">
        <div
          className={`pointer-events-auto mx-auto flex items-center justify-between rounded-full border backdrop-blur-md transition-all duration-300 ${
            scrolled ? "max-w-5xl py-1.5 pl-4 pr-1.5 sm:pl-5" : "max-w-6xl py-2 pl-4 pr-2 sm:pl-6"
          } ${pillClasses}`}
        >
          <Link href="/" aria-label="Cushion home" className="shrink-0 py-1">
            <CushionLockup tone={darkTone ? "dark" : "light"} size="sm" />
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  darkTone
                    ? "text-[var(--bone-2)] hover:bg-white/10 hover:text-[var(--bone)]"
                    : "text-[var(--ink-2)] hover:bg-[var(--subtle)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <ArrowDiscButton
                href="/app"
                variant={darkTone ? "bone" : "ink"}
                className="!py-1.5 !pl-4 !pr-1.5 !text-xs"
              >
                Open Desk
              </ArrowDiscButton>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-sheet"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              className={`inline-flex md:hidden h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                darkTone
                  ? "border-[var(--obs-line)] bg-[var(--obs-2)] text-[var(--bone)]"
                  : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
              }`}
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          id="mobile-nav-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 md:hidden flex flex-col justify-between bg-[var(--obs-0)] text-[var(--bone)] px-5 pb-8 pt-5"
        >
          <div className="flex items-center justify-between">
            <Link href="/" onClick={() => setMenuOpen(false)}>
              <CushionLockup tone="dark" size="sm" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--obs-line)] bg-[var(--obs-1)] text-[var(--bone)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex flex-col gap-2 py-8">
            {NAV_LINKS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-baseline justify-between border-b border-[var(--obs-line)] py-3.5 text-2xl font-bold tracking-[-0.03em] text-[var(--bone)]"
              >
                <span>{item.label}</span>
                <span className="font-mono text-xs text-[var(--bone-muted)]">
                  0{idx + 1}
                </span>
              </a>
            ))}
          </nav>

          <div className="flex flex-col gap-3">
            <ArrowDiscButton
              href="/app"
              variant="bone"
              onClick={() => setMenuOpen(false)}
              className="w-full justify-between !py-2.5 !pl-5 !pr-2.5"
            >
              Open Protection Desk
            </ArrowDiscButton>
            <Link
              href="/app?mode=replay"
              onClick={() => setMenuOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--obs-line)] bg-[var(--obs-1)] px-5 py-3 text-sm font-semibold text-[var(--bone)]"
            >
              <Play className="h-3.5 w-3.5 text-[var(--amber-lit)] fill-current" />
              Run Stock Split Replay
            </Link>
            <p className="mt-1 text-center font-mono text-[11px] text-[var(--bone-muted)]">
              Robinhood Chain (4663) · Morpho Blue
            </p>
          </div>
        </div>
      )}
    </>
  );
}
