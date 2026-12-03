import { useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "profile-manager";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${PREFIX}:${key}`);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** State synced to localStorage. Writes are debounced to keep typing smooth. */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => read(key, initial));
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      try {
        window.localStorage.setItem(`${PREFIX}:${key}`, JSON.stringify(value));
      } catch {
        /* quota exceeded or storage disabled — the app keeps working in memory */
      }
    }, 250);
    return () => window.clearTimeout(timer.current);
  }, [key, value]);

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(`${PREFIX}:${key}`);
    } catch {
      /* ignore */
    }
    setValue(initial);
  }, [key, initial]);

  return [value, setValue, reset] as const;
}

export function clearAllPersisted(): void {
  try {
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(`${PREFIX}:`))
      .forEach((k) => window.localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}
