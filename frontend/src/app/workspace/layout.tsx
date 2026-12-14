"use client";

import { ReactNode, Suspense } from "react";
import { Shell } from "@/components/shell";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-muted">Opening the desk…</div>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
