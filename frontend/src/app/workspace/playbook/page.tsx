"use client";

import { useEffect, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import type { PlaybookDocument } from "@/lib/types";

const DICTIONARY_LABELS: Record<string, string> = {
  overdueRule: "Overdue",
  missingDateRule: "Missing date",
  urgencyRule: "Urgency",
  closedRule: "Closed",
  approvalRule: "Approval",
  concessionRule: "Concessions",
  changeRule: "Date changes",
  draftRule: "Drafts",
  trustRule: "Trust",
  clock: "Clock",
};

export default function PlaybookPage() {
  const [doc, setDoc] = useState<PlaybookDocument | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<PlaybookDocument>("/playbook")
      .then((response) => setDoc(response.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <p className="text-danger">{error}</p>;
  if (!doc) return <p className="text-muted">Loading the playbook…</p>;

  return (
    <div className="fade-in mx-auto max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">{doc.subtitle}</p>
      <h1 className="font-display mt-2 text-5xl tracking-tight">{doc.title}</h1>
      <p className="mt-3 text-muted">Reference date {doc.referenceDate}. These sections are source data. They do not override the application rules.</p>
      <div className="mt-8 space-y-4">
        {doc.sections.map((section) => (
          <article key={section.id} className="so-card p-5">
            <p className="font-mono text-sm text-copper">{section.id}</p>
            <h2 className="font-display mt-1 text-3xl tracking-tight">{section.title}</h2>
            <p className="mt-3 leading-relaxed">{section.body}</p>
          </article>
        ))}
      </div>
      <h2 className="font-display mt-10 text-3xl">Data dictionary</h2>
      <div className="mt-4 space-y-3">
        {Object.entries(doc.dictionary).map(([key, value]) => (
          <article key={key} className="so-card p-4">
            <h3 className="font-semibold">{DICTIONARY_LABELS[key] ?? key}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{value}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
