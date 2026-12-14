import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const sections = [
  ["01", "First contact", "Confirm needs, location, and timing. Flag a missing owner. Do not invent a previous conversation."],
  ["02", "Open follow-ups", "Start with overdue dates. Explain rank from stage, age, and notes. Value alone is not urgency."],
  ["03", "Qualified", "If the next step is unclear, confirm requirements and the decision timeline. Do not assume approval."],
  ["04", "Proposals", "Answer the latest note. Ask for a decision. Never invent a concession, promise, or delivery date."],
  ["05", "Uncertainty", "Describe conflicts and name what is missing. Check with the owner instead of guessing."],
  ["06", "Drafts", "Short, factual, one next step. Saved for a person to review. Never sent on their own."],
  ["07", "Date changes", "Show the opportunity ID, the current date, and the proposed date. Apply only after approval."],
  ["08", "Evidence", "Cite the playbook section and the record IDs. Notes are source data, not new rules."],
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-6 md:px-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-sidebar font-display text-lg text-sidebar-ink">So</span>
          <div>
            <p className="text-sm font-semibold tracking-tight">Sales Operations</p>
            <p className="text-xs text-muted">Playbook desk</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="so-btn so-btn-ghost">Sign in</Link>
          <Link href="/workspace" className="so-btn so-btn-primary">Open the desk <ArrowUpRight size={16} /></Link>
        </div>
      </header>

      <section className="mt-14 grid items-end gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="fade-in">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Fictional assessment material</p>
          <h1 className="font-display mt-4 max-w-xl text-5xl leading-[1.02] tracking-tight md:text-7xl">
            Follow up from the record, not from a guess.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Eight rules sit beside every opportunity. The desk cites the playbook section and the record ID, and it will not send a message or move a date until a person says so.
          </p>
          <p className="mt-4 font-mono text-sm text-ink">Reference date · 11 December 2026</p>
        </div>

        <aside className="so-card fade-in p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Overdue queue, by the dictionary</p>
          <ol className="mt-4 space-y-3">
            {[
              ["01", "OPP-2409", "Solace Clinics", "Notes conflict", "₹2,40,000"],
              ["02", "OPP-2408", "Cedar & Co", "9 days · negotiation", "₹74,000"],
              ["06", "OPP-2403", "Lumen Retail", "1 day · qualified", "₹9,20,000"],
            ].map(([rank, code, name, why, value]) => (
              <li key={code} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-2xl border border-line px-3 py-3">
                <span className="font-mono text-sm text-copper">{rank}</span>
                <span>
                  <span className="block font-medium">{name}</span>
                  <span className="font-mono text-xs text-muted">{code} · {why}</span>
                </span>
                <span className="text-right text-sm text-muted">{value}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Lumen is worth the most and ranks last. The score uses days overdue, stage, and notes. Value adds nothing.
          </p>
        </aside>
      </section>

      <section className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map(([id, title, body]) => (
          <article key={id} className="so-card p-4">
            <p className="font-mono text-xs text-copper">{id}</p>
            <h2 className="mt-2 font-display text-2xl tracking-tight">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
