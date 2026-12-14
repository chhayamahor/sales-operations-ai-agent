"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { BookOpen, LogOut, Moon, Plus, Sun } from "lucide-react";
import { clearSession } from "@/lib/api";
import { useSession } from "@/lib/session";
import { QUEUES } from "@/lib/types";

export function Shell({ children }: { children: ReactNode }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const queue = params.get("queue") ?? "overdue";
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    const stored = localStorage.getItem("salesops_theme") === "dark";
    setDark(stored);
    document.documentElement.classList.toggle("dark", stored);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("salesops_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  }

  if (loading || !user) {
    return <div className="grid min-h-screen place-items-center text-muted">Opening the desk…</div>;
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="flex flex-col bg-sidebar px-4 py-5 text-sidebar-ink lg:h-screen lg:sticky lg:top-0">
        <Link href="/workspace" className="flex items-center gap-3 px-2">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-copper font-display text-lg text-white">So</span>
          <span>
            <span className="block text-sm font-semibold">Sales Operations</span>
            <span className="block text-xs text-sidebar-muted">11 Dec 2026</span>
          </span>
        </Link>
        <nav className="mt-8 flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {QUEUES.map((item) => {
            const href = item.id === "overdue" ? "/workspace" : `/workspace?queue=${item.id}`;
            const active = pathname === "/workspace" && queue === item.id;
            return (
              <Link
                key={item.id}
                href={href}
                className={`whitespace-nowrap rounded-2xl px-3 py-2 text-sm ${active ? "bg-white/10 text-white" : "text-sidebar-muted hover:bg-white/5 hover:text-sidebar-ink"}`}
              >
                <span className="block font-medium">{item.label}</span>
                <span className="hidden text-xs opacity-75 lg:block">{item.hint}</span>
              </Link>
            );
          })}
          <Link
            href="/workspace/playbook"
            className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-sm ${pathname.startsWith("/workspace/playbook") ? "bg-white/10 text-white" : "text-sidebar-muted hover:bg-white/5"}`}
          >
            <BookOpen size={16} /> Playbook
          </Link>
        </nav>
        <div className="mt-6 flex items-center justify-between gap-2 px-2 lg:mt-auto">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-sidebar-muted">{user.email}</p>
          </div>
          <div className="flex gap-1">
            <button className="rounded-full p-2 text-sidebar-muted hover:bg-white/10" onClick={toggleTheme} type="button" aria-label="Toggle theme">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              className="rounded-full p-2 text-sidebar-muted hover:bg-white/10"
              type="button"
              aria-label="Sign out"
              onClick={() => {
                clearSession();
                router.replace("/login");
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex items-center justify-end px-5 pt-5">
          <Link href="/workspace/opportunities/new" className="so-btn so-btn-copper">
            <Plus size={16} /> New opportunity
          </Link>
        </div>
        <div className="px-5 pb-12 pt-4 md:px-8">{children}</div>
      </div>
    </div>
  );
}
