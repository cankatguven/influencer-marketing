"use client";
import { useEffect, useState } from "react";
import { savedPosts } from "@/infrastructure/creator-profile-cache";
import type { LookupPostsResult } from "./creator-lookup-types";
import { loadPosts, lookupRef } from "./creator-profile-data";

/** A stored answer takes under a second; a creator read live can take several. */
const PATIENCE = 10_000;
/** A list asks for up to ten creators at once; the provider is asked for a few at a time. */
const AT_ONCE = 3;
let running = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(run: () => Promise<T>) {
  if (running >= AT_ONCE) await new Promise<void>((resolve) => waiting.push(resolve));
  else running++;
  try {
    return await run();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

const typical = (data: LookupPostsResult) => data.metrics?.medianViews ?? null;

/**
 * What a creator's recent posts usually reach: undefined while it loads, null when it is
 * not known. Free, and shared with the creator's profile page. After the wait the caller
 * goes on without it, so a figure on screen does not change later.
 */
export function useTypicalViews(id: string, enabled: boolean): number | null | undefined {
  const [loaded, setLoaded] = useState<{ id: string; views: number | null } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const ref = lookupRef(id);
    const cached = savedPosts(id);
    if (!ref || cached) return setLoaded({ id, views: cached ? typical(cached.data) : null });
    let open = true;
    const settle = (views: number | null) => {
      if (open) setLoaded({ id, views });
      open = false;
    };
    const timer = setTimeout(() => settle(null), PATIENCE);
    inTurn(async () => {
      if (open) settle(typical(await loadPosts(id, ref)));
    }).catch(() => settle(null));
    return () => {
      open = false;
      clearTimeout(timer);
    };
  }, [id, enabled]);
  return loaded?.id === id ? loaded.views : undefined;
}
