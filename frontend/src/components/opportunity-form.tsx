"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { STAGE_LABEL, type OpportunityDetail, type User } from "@/lib/types";

const STAGES = Object.keys(STAGE_LABEL);

export function OpportunityForm() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    customerName: "",
    needs: "",
    location: "",
    timing: "",
    stage: "new_enquiry",
    value: "",
    nextStep: "",
    followUpDate: "",
    ownerId: "",
  });

  useEffect(() => {
    api.get<User[]>("/users").then((response) => setUsers(response.data)).catch((err) => setError(getErrorMessage(err)));
  }, []);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const { data } = await api.post<OpportunityDetail>("/opportunities", {
        customerName: form.customerName,
        needs: form.needs || undefined,
        location: form.location || undefined,
        timing: form.timing || undefined,
        stage: form.stage,
        value: form.value ? Number(form.value) : undefined,
        nextStep: form.nextStep || undefined,
        followUpDate: form.followUpDate ? `${form.followUpDate}T00:00:00.000Z` : undefined,
        ownerId: form.ownerId || undefined,
      });
      router.push(`/workspace/opportunities/${data.code}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="so-card fade-in mx-auto max-w-2xl space-y-4 p-6">
      <div>
        <h1 className="font-display text-4xl tracking-tight">New opportunity</h1>
        <p className="mt-2 text-sm text-muted">
          Leave unknown fields blank. The first follow-up date is part of creating the record. Later changes need approval.
        </p>
      </div>
      <label className="block text-sm font-medium">Customer
        <input className="so-input mt-1" value={form.customerName} onChange={(event) => set("customerName", event.target.value)} required />
      </label>
      <label className="block text-sm font-medium">Needs
        <textarea className="so-input mt-1 min-h-20" value={form.needs} onChange={(event) => set("needs", event.target.value)} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Location
          <input className="so-input mt-1" value={form.location} onChange={(event) => set("location", event.target.value)} />
        </label>
        <label className="text-sm font-medium">Timing
          <input className="so-input mt-1" value={form.timing} onChange={(event) => set("timing", event.target.value)} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Stage
          <select className="so-input mt-1" value={form.stage} onChange={(event) => set("stage", event.target.value)}>
            {STAGES.map((stage) => <option key={stage} value={stage}>{STAGE_LABEL[stage]}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Value (INR, optional)
          <input className="so-input mt-1" inputMode="decimal" value={form.value} onChange={(event) => set("value", event.target.value)} />
        </label>
      </div>
      <label className="block text-sm font-medium">Recorded next step
        <input className="so-input mt-1" value={form.nextStep} onChange={(event) => set("nextStep", event.target.value)} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">Initial follow-up date
          <input className="so-input mt-1" type="date" value={form.followUpDate} onChange={(event) => set("followUpDate", event.target.value)} />
        </label>
        <label className="text-sm font-medium">Owner
          <select className="so-input mt-1" value={form.ownerId} onChange={(event) => set("ownerId", event.target.value)}>
            <option value="">Unassigned</option>
            {users.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>
        </label>
      </div>
      {error ? <p className="rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p> : null}
      <button className="so-btn so-btn-primary" disabled={pending} type="submit">{pending ? "Saving…" : "Create record"}</button>
    </form>
  );
}
