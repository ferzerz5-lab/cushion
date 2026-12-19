"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function Stage({
  children,
  className = "",
  immediate = false,
}: {
  children: React.ReactNode;
  className?: string;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      setVisible(true);
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [immediate]);

  return (
    <div ref={ref} data-stage="true" data-visible={visible ? "true" : "false"} className={className}>
      {children}
    </div>
  );
}

export function MaskedHeadline({
  lines,
  as = "h1",
  className = "",
  baseDelayMs = 60,
}: {
  lines: string[];
  as?: "h1" | "h2";
  className?: string;
  baseDelayMs?: number;
}) {
  const Tag = as;
  return (
    <Tag className={className}>
      {lines.map((line, i) => (
        <span key={line} className="line-mask">
          <span
            className="line-mask-inner"
            style={{ animationDelay: `${baseDelayMs + i * 95}ms` }}
          >
            {line}
          </span>
        </span>
      ))}
    </Tag>
  );
}

export function ArrowDiscButton({
  href,
  children,
  variant = "ink",
  className = "",
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "ink" | "bone";
  className?: string;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  const handleMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 5;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleLeave = () => {
    const el = ref.current;
    if (el) el.style.transform = "translate3d(0, 0, 0)";
  };

  const shell =
    variant === "bone"
      ? "bg-[var(--bone)] text-[var(--obs-0)] hover:bg-white border border-transparent"
      : "bg-[var(--ink)] text-[var(--bone)] hover:bg-[#1C1F26] border border-transparent";

  const disc =
    variant === "bone"
      ? "bg-[var(--pine)] text-[var(--bone)]"
      : "bg-[var(--pine-lit)] text-[var(--obs-0)]";

  return (
    <Link
      ref={ref}
      href={href}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`arrow-disc-btn inline-flex items-center gap-3 rounded-full py-2 pl-5 pr-2 text-sm font-semibold whitespace-nowrap ${shell} ${className}`}
    >
      <span>{children}</span>
      <span
        className={`arrow-disc-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${disc}`}
      >
        <ArrowUpRight className="h-4 w-4" strokeWidth={2.25} />
      </span>
    </Link>
  );
}
