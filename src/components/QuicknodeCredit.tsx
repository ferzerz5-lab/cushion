import React from "react";

interface QuicknodeCreditProps {
  align?: "left" | "center" | "right";
}

export function QuicknodeCredit({ align = "left" }: QuicknodeCreditProps) {
  const alignClass =
    align === "center"
      ? "items-center text-center"
      : align === "right"
        ? "items-end text-right"
        : "items-start text-left";

  return (
    <a
      href="https://www.quicknode.com"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Powered by Quicknode"
      className={`inline-flex flex-col gap-1.5 ${alignClass} group`}
    >
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 group-hover:text-slate-300 transition-colors">
        POWERED BY
      </span>
      <img
        src="/quicknode-logo.svg"
        alt="Quicknode"
        width={132}
        height={21}
        className="h-[21px] w-auto opacity-95 group-hover:opacity-100 transition-opacity"
      />
    </a>
  );
}
