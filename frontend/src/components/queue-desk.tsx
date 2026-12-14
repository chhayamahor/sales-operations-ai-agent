"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { QUEUES, STAGE_LABEL, type QueueResponse } from "@/lib/types";

export function QueueDesk() {
  const params = useSearchParams();
  const queue = params.get("queue") ?? "overdue";
  const meta = QUEUES.find((item) => item.id === queue) ?? QUEUES[0];
  const copy: Record<string, { kicker: string; lede: string }> = {
    overdue: {
      kicker: "Playbook 02 · data dictionary",
      lede: "Application clock {date}. A follow-up is overdue only when its date is before that day. Closed records are excluded. Value is shown and never scored.",
    },
    first_contact: {
      kicker: "Playbook 01 · first contact",
      lede: "New enquiries. Confirm only the needs, location, and timing on the record. Flag a missing owner. Do not invent a previous conversation.",
    },
    qualified: {
      kicker: "Playbook 03 · qualified",
      lede: "Review the recorded next step. If it is unclear, the draft asks for requirements and a decision timeline. Approval is cited only when a note says so.",
    },
    commercial: {
      kicker: "Playbook 04 · proposals and negotiations",
      lede: "Guidance addresses the latest note, such as delivery or payment terms, and asks for a decision. It does not invent a concession, a promise, or a delivery date.",
    },
    missing_date: {
      kicker: "Playbook 02 · missing dates",
      lede: "Open records with no follow-up date. They are flagged for review and are not scored as overdue.",
    },
    unassigned: {
      kicker: "Playbook 01 · assignment",
      lede: "Open records with no owner. They are flagged for assignment.",
    },
    all: {
      kicker: "Full book",
      lede: "Every record, including closed ones. Closed opportunities stay out of the overdue queue even when their date is in the past.",
    },
  };
  const section = copy[queue] ?? copy.overdue;
  const [data, setData] = useState<QueueResponse | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    setError("");
    api
      .get<QueueResponse>("/opportunities", { params: { queue } })
      .then((response) => {
        if (!cancelled) setData(response.data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [queue]);

  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!data) return [];
    if (!needle) return data.items;
    return data.items.filter((item) =>
      `${item.code} ${item.customerName} ${item.owner?.name ?? ""}`.toLowerCase().includes(needle),
    );
  }, [data, query]);

  return (
    <div className="fade-in">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">{section.kicker}</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight md:text-5xl">{meta.label}</h1>
          <p className="mt-2 max-w-2xl text-muted">
            {section.lede.replace("{date}", data?.asOfLabel ?? "11 December 2026")}
          </p>
        </div>
        <input
          className="so-input max-w-xs"
          placeholder="Search customer or ID"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {error ? <p className="mt-6 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p> : null}
      {!data && !error ? <p className="mt-8 text-muted">Reading the book…</p> : null}

      <div className="mt-6 space-y-4">
        {data && items.length === 0 ? (
          <div className="so-card p-8 text-muted">Nothing in this queue matches the dictionary rule.</div>
        ) : null}
        {items.map((item) => (
          <article key={item.id} className="so-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex gap-4">
                <span className="font-mono text-sm text-copper">{item.rank ? String(item.rank).padStart(2, "0") : "—"}</span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-3xl tracking-tight">{item.customerName}</h2>
                    <span className="so-chip">{STAGE_LABEL[item.stage] ?? item.stage}</span>
                    {item.overdue ? <span className="so-chip bg-danger-soft text-danger">{item.daysOverdue}d overdue</span> : null}
                    {item.missingFollowUpDate ? <span className="so-chip bg-warn-soft text-warn">Date missing</span> : null}
                    {item.unassigned ? <span className="so-chip bg-copper-soft text-copper">Unassigned</span> : null}
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted">{item.code} · {item.headline}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold">{item.valueLabel}</p>
                <p className="text-xs text-muted">Value · 0 rank points</p>
              </div>
            </div>

            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
              {item.reasons.slice(0, 3).map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {item.citations.playbook.map((section) => (
                  <span key={section} className="so-chip bg-teal-soft text-teal">§{section}</span>
                ))}
                <span className="so-chip font-mono">{item.owner?.name ?? "No owner"}</span>
                <span className="so-chip font-mono">{item.followUpDateLabel ?? "No date"}</span>
              </div>
              <Link href={`/workspace/opportunities/${item.code}`} className="so-btn so-btn-ghost">
                Open record
              </Link>
            </div>

            {item.scoreBreakdown ? (
              <details className="mt-3 text-sm text-muted">
                <summary className="cursor-pointer font-medium text-ink">How this rank was calculated</summary>
                <p className="mt-2">
                  {item.scoreBreakdown.daysOverdue} day{item.scoreBreakdown.daysOverdue === 1 ? "" : "s"} × 2 = {item.scoreBreakdown.daysPoints}. Stage weight {item.scoreBreakdown.stageWeight} × 3 = {item.scoreBreakdown.stagePoints}. Signals × 4 = {item.scoreBreakdown.signalPoints} ({item.scoreBreakdown.signalNotes.join("; ")}). Value × 0 = 0. Total {item.scoreBreakdown.total}.
                </p>
              </details>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
