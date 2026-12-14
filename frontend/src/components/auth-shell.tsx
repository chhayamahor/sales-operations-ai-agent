"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
      <section className="hidden bg-sidebar px-10 py-10 text-sidebar-ink lg:flex lg:flex-col lg:justify-between">
        <p className="font-display text-3xl">So</p>
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-sidebar-muted">Reference date</p>
          <h1 className="font-display mt-3 text-5xl leading-tight">11 December 2026</h1>
          <p className="mt-4 max-w-sm text-sidebar-muted">
            Overdue means the follow-up date is before this day. Closed work stays out of the queue. A missing date is a flag, not a score.
          </p>
        </div>
        <p className="text-sm text-sidebar-muted">Sales Operations Playbook</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md fade-in">
          <Link href="/" className="text-sm text-muted">← Back</Link>
          <h2 className="font-display mt-6 text-4xl tracking-tight">{title}</h2>
          <p className="mt-2 text-muted">{lede}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </main>
  );
}
