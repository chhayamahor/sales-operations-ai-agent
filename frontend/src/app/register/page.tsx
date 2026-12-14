"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { api, getErrorMessage, saveSession } from "@/lib/api";
import type { User } from "@/lib/types";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const { data } = await api.post<{ accessToken: string; user: User }>("/auth/register", {
        name,
        email,
        password,
      });
      saveSession(data.accessToken, data.user);
      router.push("/workspace");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell title="Create an account" lede="You will see the same fictional pipeline as the sample users.">
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block text-sm font-medium">
          Name
          <input className="so-input mt-1" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
        </label>
        <label className="block text-sm font-medium">
          Email
          <input className="so-input mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input className="so-input mt-1" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
        </label>
        {error ? <p className="rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p> : null}
        <button className="so-btn so-btn-primary w-full" disabled={pending} type="submit">
          {pending ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-sm text-muted">
        Already have an account? <Link className="font-semibold text-ink" href="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
