"use client";
import { useEffect, useState } from "react";
import type { ZodType } from "zod";
/** A temporary, account-scoped setup draft. Never replaces a logged workout. */
export function useSessionDraft<T>(
  key: string | null,
  schema: ZodType<T>,
  initial: T,
) {
  const [value, setValue] = useState<T>(initial);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let next = initial;
    try {
      const raw = JSON.parse(sessionStorage.getItem(key) || "null");
      const parsed = schema.safeParse(raw?.value);
      if (parsed.success && Date.now() - raw.savedAt < 86400000)
        next = parsed.data;
    } catch {
      /* Storage is optional. */
    }
    setValue(next);
    setLoadedKey(key);
    // The key identifies the initial selection; rerenders must not reset edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, schema]);
  useEffect(() => {
    if (!key || loadedKey !== key) return;
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ value, savedAt: Date.now() }),
      );
    } catch {
      /* Keep the in-memory copy. */
    }
  }, [key, loadedKey, value]);
  return [value, setValue, !key || loadedKey === key] as const;
}
