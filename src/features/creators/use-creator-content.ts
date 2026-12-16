"use client";
import { useEffect, useState } from "react";
import { savedAnalysis } from "@/infrastructure/creator-profile-cache";
import type { LookupContentAnalysis } from "./creator-lookup-types";
import { loadAnalysis, lookupRef } from "./creator-profile-data";

/** A first, live read takes about six seconds; a stored one well under a second. */
const PATIENCE = 8_000;

/**
 * What a creator's recent captions are about: undefined while it loads, null when it is
 * not known. It is free and kept until the demo is reset. After the wait the caller goes on without
 * it and the text does not change again; a late answer is there for the next visit.
 * Without an id nothing is read.
 */
export function useCreatorContent(id: string | null): LookupContentAnalysis | null | undefined {
  const [loaded, setLoaded] = useState<{ id: string | null; content: LookupContentAnalysis | null } | null>(null);
  useEffect(() => {
    const ref = id && lookupRef(id);
    const cached = id && savedAnalysis(id)?.data;
    if (!id || !ref || cached) return setLoaded({ id, content: cached || null });
    let open = true;
    const settle = (content: LookupContentAnalysis | null) => {
      if (open) setLoaded({ id, content });
      open = false;
    };
    const timer = setTimeout(() => settle(null), PATIENCE);
    loadAnalysis(id, ref).then(settle, () => settle(null));
    return () => {
      open = false;
      clearTimeout(timer);
    };
  }, [id]);
  return loaded?.id === id ? loaded.content : undefined;
}
