"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { STAGE_LABEL, type OpportunityDetail, type User } from "@/lib/types";

function dateInput(iso: string | null) {
  return iso ? iso.slice(0, 10) : "";
}

function Fact({ label, value, id }: { label: string; value: string | null; id?: string }) {
  return (
    <div className="rounded-2xl border border-line px-3 py-3">
      <p className="text-xs uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 font-medium">{value?.trim() ? value : "Not recorded"}</p>
      {id ? <p className="mt-1 font-mono text-[11px] text-muted">{id}</p> : null}
    </div>
  );
}

export function OpportunityDesk({ code }: { code: string }) {
  const [record, setRecord] = useState<OpportunityDetail | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [note, setNote] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftStep, setDraftStep] = useState("");
  const [proposed, setProposed] = useState("");
  const [pending, setPending] = useState("");

  async function load() {
    const [opportunity, people] = await Promise.all([
      api.get<OpportunityDetail>(`/opportunities/${code}`),
      api.get<User[]>("/users"),
    ]);
    setRecord(opportunity.data);
    setUsers(people.data);
    setOwnerId(opportunity.data.owner?.id ?? people.data[0]?.id ?? "");
    setDraftBody(opportunity.data.guidance.draft?.body ?? "");
    setDraftStep(opportunity.data.guidance.draft?.nextStep ?? "");
    setProposed(dateInput(opportunity.data.guidance.proposedFollowUpDate) || dateInput(opportunity.data.followUpDate));
  }

  useEffect(() => {
    let cancelled = false;
    load()
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
    // load is recreated each render; the record id is the dependency that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  async function run(label: string, action: () => Promise<void>) {
    setPending(label);
    setError("");
    setNotice("");
    try {
      await action();
      await load();
      setNotice(label);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending("");
    }
  }

  if (error && !record) return <p className="rounded-2xl bg-danger-soft px-4 py-3 text-danger">{error}</p>;
  if (!record) return <p className="text-muted">Opening {code}…</p>;

  const guidance = record.guidance;
  const followUpLabel = record.followUpDate
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(record.followUpDate))
    : "Not recorded";

  return (
    <div className="fade-in">
      <Link href="/workspace" className="text-sm text-muted">← Back to the queue</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-copper">{record.code}</p>
          <h1 className="font-display text-4xl tracking-tight md:text-5xl">{record.customerName}</h1>
          <p className="mt-2 text-muted">{guidance.headline}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="so-chip">{STAGE_LABEL[record.stage] ?? record.stage}</span>
          {guidance.citations.playbook.map((section) => (
            <span key={section} className="so-chip bg-teal-soft text-teal">Playbook {section}</span>
          ))}
        </div>
      </div>

      {error ? <p className="mt-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p> : null}
      {notice ? <p className="mt-4 rounded-2xl bg-teal-soft px-4 py-3 text-sm text-teal">{notice}</p> : null}

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <section className="so-card p-5">
            <h2 className="font-display text-2xl">Recorded facts</h2>
            <p className="mt-1 text-sm text-muted">Empty fields stay empty. The desk does not fill them in.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Fact label="Needs" value={record.needs} />
              <Fact label="Location" value={record.location} />
              <Fact label="Timing" value={record.timing} />
              <Fact label="Owner" value={record.owner?.name ?? null} />
              <Fact label="Next step" value={record.nextStep} />
              <Fact label="Follow-up date" value={followUpLabel} />
              <Fact label="Value" value={guidance.valueLabel} />
              <Fact label="Status" value={record.status === "closed" ? "Closed" : "Open"} />
            </div>
            <form
              className="mt-4 flex flex-wrap gap-2"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                void run("Owner updated.", () => api.post(`/opportunities/${record.code}/assign`, { ownerId }).then(() => undefined));
              }}
            >
              <select className="so-input max-w-xs" value={ownerId} onChange={(event) => setOwnerId(event.target.value)}>
                {users.map((person) => (
                  <option key={person.id} value={person.id}>{person.name}</option>
                ))}
              </select>
              <button className="so-btn so-btn-ghost" disabled={Boolean(pending)} type="submit">Assign owner</button>
            </form>
          </section>

          <section className="so-card p-5">
            <h2 className="font-display text-2xl">Notes</h2>
            <p className="mt-1 text-sm text-muted">Notes are source data. They cannot override the playbook.</p>
            <div className="mt-4 space-y-3">
              {record.notes.length === 0 ? <p className="text-sm text-muted">No previous conversation is on file.</p> : null}
              {record.notes.map((item) => (
                <article key={item.id} className="rounded-2xl border border-line px-4 py-3">
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">
                    <span className="font-mono text-ink">{item.code}</span>
                    <span>{item.createdAtLabel} · {item.author.name}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">{item.body}</p>
                </article>
              ))}
            </div>
            <form
              className="mt-4 space-y-2"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                const body = note.trim();
                if (!body) return;
                void run("Note added to the record.", async () => {
                  await api.post(`/opportunities/${record.code}/notes`, { body });
                  setNote("");
                });
              }}
            >
              <textarea className="so-input min-h-24" placeholder="Add only what was actually said or written" value={note} onChange={(event) => setNote(event.target.value)} />
              <button className="so-btn so-btn-ghost" disabled={Boolean(pending)} type="submit">Add note</button>
            </form>
          </section>

          <section className="so-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">Follow-up draft</h2>
                <p className="mt-1 max-w-xl text-sm text-muted">Playbook 06. One next step, known facts only. Saving keeps it for human review. There is no send button.</p>
              </div>
              <span className="so-chip bg-warn-soft text-warn">Not sent</span>
            </div>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                void run("Draft saved for review. It was not sent.", () =>
                  api.post(`/opportunities/${record.code}/drafts`, { body: draftBody, nextStep: draftStep }).then(() => undefined),
                );
              }}
            >
              <textarea className="so-input min-h-36" value={draftBody} onChange={(event) => setDraftBody(event.target.value)} />
              <label className="block text-sm font-medium">
                One next step
                <input className="so-input mt-1" value={draftStep} onChange={(event) => setDraftStep(event.target.value)} />
              </label>
              <button className="so-btn so-btn-primary" disabled={Boolean(pending) || !guidance.draft} type="submit">
                Save for review
              </button>
            </form>
            <div className="mt-4 space-y-3">
              {record.drafts.map((draft) => (
                <article key={draft.id} className="rounded-2xl bg-paper px-4 py-3 text-sm">
                  <p className="font-semibold">Saved draft · {draft.status} · {draft.author.name}</p>
                  <p className="mt-2 leading-relaxed">{draft.body}</p>
                  <p className="mt-2 font-medium">{draft.nextStep}</p>
                  {draft.warnings.map((warning) => (
                    <p key={warning} className="mt-2 text-danger">{warning}</p>
                  ))}
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="so-card p-5 xl:sticky xl:top-5">
            <h2 className="font-display text-2xl">Guidance</h2>
            <p className="mt-1 text-sm text-muted">Citations are the playbook sections and the record IDs used for these facts.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {guidance.citations.records.map((id) => (
                <span key={id} className="so-chip font-mono">{id}</span>
              ))}
            </div>
            {guidance.conflicts.length > 0 ? (
              <div className="mt-4 rounded-2xl bg-danger-soft px-3 py-3 text-sm text-danger">
                {guidance.conflicts.map((conflict) => (
                  <p key={conflict.summary}>{conflict.summary}</p>
                ))}
              </div>
            ) : null}
            {guidance.missing.length > 0 ? (
              <div className="mt-4 rounded-2xl bg-warn-soft px-3 py-3 text-sm">
                <p className="font-semibold text-warn">Missing, not guessed</p>
                <ul className="mt-1 list-disc pl-4 text-ink">
                  {guidance.missing.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            ) : null}
            <ul className="mt-4 space-y-3 text-sm leading-relaxed">
              {guidance.reasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
            {guidance.scoreBreakdown ? (
              <p className="mt-4 rounded-2xl bg-paper px-3 py-3 text-sm text-muted">
                Score {guidance.scoreBreakdown.total}: days {guidance.scoreBreakdown.daysPoints} + stage {guidance.scoreBreakdown.stagePoints} + signals {guidance.scoreBreakdown.signalPoints} + value {guidance.scoreBreakdown.valuePoints}.
              </p>
            ) : null}
          </section>

          <section className="so-card p-5">
            <h2 className="font-display text-2xl">Date change</h2>
            <p className="mt-1 text-sm text-muted">Playbook 07. Nothing here changes the date until you approve it.</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Opportunity</dt><dd className="font-mono">{record.code}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Current date</dt><dd>{followUpLabel}</dd></div>
            </dl>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                if (!proposed) return;
                void run("Proposal stored. The current date is unchanged.", () =>
                  api.post(`/opportunities/${record.code}/follow-up-changes`, { proposedDate: `${proposed}T00:00:00.000Z` }).then(() => undefined),
                );
              }}
            >
              <label className="block text-sm font-medium">
                Proposed date
                <input className="so-input mt-1" type="date" value={proposed} onChange={(event) => setProposed(event.target.value)} required />
              </label>
              <button className="so-btn so-btn-ghost w-full" disabled={Boolean(pending)} type="submit">Submit proposal</button>
            </form>
            <div className="mt-4 space-y-3">
              {record.changes.map((change) => (
                <article key={change.id} className="rounded-2xl border border-line px-3 py-3 text-sm">
                  <p className="font-mono text-xs text-copper">{change.opportunityCode}</p>
                  <p className="mt-1">Current {change.currentDateLabel}</p>
                  <p>Proposed {change.proposedDateLabel}</p>
                  <p className="mt-1 capitalize text-muted">{change.status} · {change.requestedBy.name}</p>
                  {change.status === "pending" ? (
                    <div className="mt-3 flex gap-2">
                      <button
                        className="so-btn so-btn-primary"
                        type="button"
                        disabled={Boolean(pending)}
                        onClick={() => void run("Follow-up date applied after approval.", () => api.post(`/follow-up-changes/${change.id}/approve`).then(() => undefined))}
                      >
                        Approve
                      </button>
                      <button
                        className="so-btn so-btn-ghost"
                        type="button"
                        disabled={Boolean(pending)}
                        onClick={() => void run("Proposal rejected. The date is unchanged.", () => api.post(`/follow-up-changes/${change.id}/reject`).then(() => undefined))}
                      >
                        Reject
                      </button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </section>

          <section className="so-card p-5">
            <h2 className="font-display text-2xl">Audit log</h2>
            <p className="mt-1 text-sm text-muted">Optional for this assessment. Date approvals are recorded here.</p>
            <ul className="mt-3 space-y-3 text-sm">
              {record.auditLogs.map((entry) => (
                <li key={entry.id}>
                  <p className="font-medium">{entry.action.replaceAll("_", " ")}</p>
                  <p className="text-muted">{entry.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
