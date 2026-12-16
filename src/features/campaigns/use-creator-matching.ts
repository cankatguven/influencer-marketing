"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  savedMatching,
  saveMatching,
  subscribeMatching,
} from "@/infrastructure/matching-cache";
import { useStore } from "@/lib/store";
import { fromLookup } from "@/features/creators/creator-directory";
import type { MatchingRequest, MatchingResult } from "./creator-matching";
import { rankWithSearchLocation } from "./search-location";

export function useCreatorMatching(
  key: string,
  request: MatchingRequest | null,
) {
  const { tenant, has, runAI, busy, transact } = useStore();
  const signature = JSON.stringify(request);
  const context = `${tenant.id}:${key}:${signature}`;
  const current = useRef(context);
  current.current = context;
  const controller = useRef<AbortController | null>(null);
  const [failure, setFailure] = useState<{
    context: string;
    message: string;
  } | null>(null);
  const cacheKey = `${tenant.id}:${key}`;
  const saved = useSyncExternalStore(
    subscribeMatching,
    () => savedMatching(cacheKey),
    () => null,
  );

  const found = saved?.signature === signature ? saved.result : null;
  // Applied when read, so suggestions saved earlier need no new search.
  const result = useMemo(
    () => found && { ...found, creators: rankWithSearchLocation(found.creators, fromLookup, found.search?.targets) },
    [found],
  );

  useEffect(() => {
    current.current = context;
    return () => {
      current.current = "";
      controller.current?.abort();
    };
  }, [context]);

  async function findMatches() {
    if (!request || !has("campaigns")) return;
    await runAI(
      "matching",
      async () => {
        const abort = new AbortController();
        controller.current = abort;
        setFailure(null);
        const timeout = setTimeout(() => abort.abort(), 125_000);
        try {
          const response = await fetch("/api/creator-matching", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
            signal: abort.signal,
          });
          const data = await response.json();
          if (!response.ok)
            throw new Error(
              data.error || "Creator matching is temporarily unavailable.",
            );
          if (!Array.isArray(data.creators))
            throw new Error(
              "Creator matching returned an unexpected response.",
            );
          if (current.current !== context) return false;
          const result = data as MatchingResult;
          // Merge against current state: a refresh must preserve agreed fees and concurrent edits.
          const applied = transact((state) => {
            if (state.activeTenant !== tenant.id) return;
            const target = state.tenants.find((item) => item.id === tenant.id)!;
            const directory = new Map(
              (target.lookupCreators ?? []).map((creator) => [
                creator.id,
                creator,
              ]),
            );
            for (const profile of result.creators) {
              const previous = directory.get(profile.id);
              directory.set(profile.id, {
                ...fromLookup(profile),
                fee: previous?.fee ?? 0,
                feeSuggested: previous?.feeSuggested,
              });
            }
            target.lookupCreators = [...directory.values()];
          }, "campaigns");
          if (!applied) return false;
          saveMatching(cacheKey, signature, result);
          return true;
        } catch (error) {
          if (current.current === context) {
            setFailure({
              context,
              message: abort.signal.aborted
                ? "Creator matching took too long. Please try again."
                : error instanceof Error
                  ? error.message
                  : "Creator matching could not be reached. Please try again.",
            });
          }
          return false;
        } finally {
          clearTimeout(timeout);
          if (controller.current === abort) controller.current = null;
        }
      },
      { live: true },
    );
  }

  return {
    result,
    error: failure?.context === context ? failure.message : "",
    busy: busy === "matching",
    disabled: !!busy || !request || !has("campaigns"),
    findMatches,
  };
}
