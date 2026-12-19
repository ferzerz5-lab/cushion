import React, { Suspense } from "react";
import { ProtectionDesk } from "@/components/ProtectionDesk";

export default function AppPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090C10] flex items-center justify-center text-sm text-slate-400">
          Loading Cushion Protection Desk...
        </div>
      }
    >
      <ProtectionDesk />
    </Suspense>
  );
}
