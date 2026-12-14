"use client";

import { useSyncExternalStore } from "react";
import { SESSION_EVENT } from "./api";
import type { User } from "./types";

export const SESSION_LOADING = "__salesops_session_loading__";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SESSION_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SESSION_EVENT, callback);
  };
}

function getUserValue() {
  return localStorage.getItem("salesops_user");
}

export function useStoredUserValue() {
  return useSyncExternalStore(subscribe, getUserValue, () => SESSION_LOADING);
}

export function useSession() {
  const raw = useStoredUserValue();
  const loading = raw === SESSION_LOADING;
  let user: User | null = null;
  if (raw && raw !== SESSION_LOADING) {
    try {
      user = JSON.parse(raw) as User;
    } catch {
      user = null;
    }
  }
  return { user, loading, authenticated: Boolean(user) };
}
