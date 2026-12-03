import { useState } from "react";

/** State remembered in this browser (a preference, not part of the document). Storage that is unavailable or corrupt falls back to `initial`. */
export function useStoredState<T>(key: string, initial: T, revive: (stored: unknown) => T = (v) => v as T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); return raw === null ? initial : revive(JSON.parse(raw)); } catch { return initial; }
  });
  const set = (next: T) => {
    setValue(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };
  return [value, set];
}
