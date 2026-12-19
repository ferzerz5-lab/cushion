import React, { Suspense } from "react";
import { ProtectionDesk } from "@/components/ProtectionDesk";

export default function ProtectionDeskPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#111214] flex items-center justify-center font-mono text-sm text-[#B6BAC4]">
          Loading Cushion Protection Desk...
        </div>
      }
    >
      <ProtectionDesk />
    </Suspense>
  );
}
