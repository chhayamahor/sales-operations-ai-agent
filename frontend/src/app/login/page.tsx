"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { api, getErrorMessage, saveSession } from "@/lib/api";
import type { User } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("maya@northwind.example");
  const [password, setPassword] = useState("Playbook123");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const { data } = await api.post<{ accessToken: string; user: User }>("/auth/login", { email, password });
      saveSession(data.accessToken, data.user);
      router.push("/workspace");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      title="Sign in to the desk"
      lede="The sample book is already loaded. Maya and Arun can both open the same fictional pipeline."
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block text-sm font-medium">
          Email
          <input className="so-input mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="block text-sm font-medium">
          Password
          <span className="relative mt-1 block">
            <input
              className="so-input pr-12"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-paper-2 hover:text-ink"
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
        {error ? <p className="rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p> : null}
        <button className="so-btn so-btn-primary w-full" disabled={pending} type="submit">
          {pending ? "Signing in…" : "Enter the desk"}
        </button>
      </form>
      <div className="mt-5 rounded-2xl bg-copper-soft px-4 py-3 text-sm leading-relaxed">
        <p className="font-semibold">Fictional demo</p>
        <p className="mt-1 font-mono text-xs">maya@northwind.example</p>
        <p className="font-mono text-xs">arun@northwind.example</p>
        <p className="mt-1">Password Playbook123</p>
      </div>
      <p className="mt-4 text-sm text-muted">
        New here? <Link className="font-semibold text-ink" href="/register">Create an account</Link>
      </p>
    </AuthShell>
  );
}

