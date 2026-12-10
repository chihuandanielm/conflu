import { useEffect, useRef } from "react";
// localStorage with every access guarded: private windows and blocked storage must never break the app.
export function load<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked; the app keeps working for this visit.
  }
}

export function remove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/**
 * Runs `onChange` when another tab changes `key` (or clears storage), so this tab reloads it before saving over it
 * (audit 2026-12-09 jkno-02: a stale second tab erased goals marked done in the first). Browsers send the storage event
 * only to other tabs, never to the one that wrote.
 */
export function useOtherTabChanges(key: string, onChange: () => void): void {
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === key || e.key === null) latest.current(); };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, [key]);
}
