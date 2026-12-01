"use client";

import { useRef, useSyncExternalStore, type SetStateAction } from "react";
import {
  readDraft,
  subscribeDrafts,
  writeDraft,
} from "@/infrastructure/session-drafts";

/** Scope keys by tenant/entity/version. Writes are synchronous, even just before navigation. */
export function useSessionState<T>(key: string, initial: T) {
  const fallback = useRef({ key, value: initial });
  if (fallback.current.key !== key) fallback.current = { key, value: initial };
  const initialValue = fallback.current.value;
  const value = useSyncExternalStore(
    subscribeDrafts,
    () => readDraft(key, initialValue),
    () => initialValue,
  );
  function setValue(next: SetStateAction<T>) {
    const previous = readDraft(key, initialValue);
    writeDraft(
      key,
      typeof next === "function" ? (next as (value: T) => T)(previous) : next,
    );
  }
  return [value, setValue] as const;
}
