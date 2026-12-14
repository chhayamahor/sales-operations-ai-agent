"use client";

import { Suspense } from "react";
import { QueueDesk } from "@/components/queue-desk";

export default function WorkspacePage() {
  return (
    <Suspense fallback={<p className="text-muted">Reading the book…</p>}>
      <QueueDesk />
    </Suspense>
  );
}
