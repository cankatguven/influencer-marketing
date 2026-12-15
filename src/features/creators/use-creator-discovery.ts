"use client";

import { useEffect, useRef, useState } from "react";
import type { Creator } from "@/domain/types";
import { creators as demoCreators } from "@/data/creators";
import {
  discoveryCooldown,
  restoreDiscovery,
  saveDiscovery,
  saveDiscoveryCooldown,
  type DiscoverySnapshot,
} from "@/infrastructure/creator-discovery-cache";
import { readDraft, writeDraft } from "@/infrastructure/session-drafts";
import { updateQuery } from "@/hooks/use-navigation-state";
import { fromLookup } from "./creator-directory";
import { similarSearchKey } from "./discovery-filter-panel";
import { filtersKey, normalizeFilters, splitKeywords } from "./discovery-filters";
import type {
  LookupSearchError,
  LookupSearchFilters,
  LookupSearchResult,
} from "./creator-lookup-types";

export const DISCOVERY_BATCH_SIZE = 12;
const browseFilters: LookupSearchFilters = {
  platform: "instagram",
  market: "",
  keyword: "",
  minFollowers: 10_000,
  maxFollowers: 500_000,
  individualsOnly: true,
};

const lastSearchKey = (tenantId: string) => `discovery:${tenantId}:last-search`;

/**
 * The results this tab last searched for, so coming back from a profile shows them
 * again. Saved results only; an address or handoff asking for another search wins.
 */
function lastSearch(tenantId: string) {
  const filters = readDraft<LookupSearchFilters | null>(lastSearchKey(tenantId), null);
  if (!filters || readDraft(similarSearchKey(tenantId), null)) return null;
  const params = new URLSearchParams(window.location.search);
  if (
    (params.get("search") ?? filters.keyword) !== filters.keyword ||
    (params.get("platform") ?? filters.platform) !== filters.platform
  )
    return null;
  const snapshot = restoreDiscovery(tenantId, filters);
  return snapshot?.result.creators.length ? { filters, snapshot } : null;
}

type Notice = LookupSearchError & { position: "top" | "bottom" };

function demoSelection(tenantId: string, filters?: LookupSearchFilters) {
  const ranked = [...demoCreators].sort((a, b) => {
    const preferred =
      tenantId === "north"
        ? /tech|gaming|design/i
        : /beauty|skincare|wellness/i;
    return (
      Number(preferred.test(b.category)) - Number(preferred.test(a.category))
    );
  });
  if (!filters) return { items: ranked, matched: false };
  const terms = splitKeywords(filters.keyword.toLowerCase());
  const matches = ranked.filter(
    (c) =>
      c.platform.toLowerCase() === filters.platform &&
      (!filters.market || c.country === filters.market) &&
      (filters.minFollowers === undefined ||
        c.followers >= filters.minFollowers) &&
      (filters.maxFollowers === undefined ||
        c.followers <= filters.maxFollowers) &&
      (!terms.length ||
        terms.some((term) =>
          `${c.name} ${c.handle} ${c.category} ${c.bio}`
            .toLowerCase()
            .includes(term),
        )),
  );
  return {
    items: matches.length ? matches : ranked,
    matched: matches.length > 0,
  };
}

export function useCreatorDiscovery(tenantId: string, enabled: boolean) {
  const [snapshot, setSnapshot] = useState<DiscoverySnapshot | null>(null);
  const snapshotRef = useRef<DiscoverySnapshot | null>(null);
  const [demo, setDemo] = useState<Creator[]>([]);
  const [extraDemo, setExtraDemo] = useState<Creator[]>([]);
  const [visible, setVisible] = useState(DISCOVERY_BATCH_SIZE);
  const [source, setSource] = useState<"live" | "saved" | "demo">("demo");
  const [isSearch, setIsSearch] = useState(false);
  const [loading, setLoading] = useState<"initial" | "more" | null>(
    enabled ? "initial" : null,
  );
  const [notice, setNotice] = useState<Notice | null>(null);
  const busy = useRef(false);
  const generation = useRef(0);
  const started = useRef(false);
  const lastRequest = useRef({
    filters: browseFilters,
    append: false,
    search: false,
  });

  function applySnapshot(value: DiscoverySnapshot, search: boolean) {
    const emptyDiscovery = !search && !value.result.creators.length;
    snapshotRef.current = emptyDiscovery ? null : value;
    setSnapshot(emptyDiscovery ? null : value);
    setSource(emptyDiscovery ? "demo" : "saved");
    setDemo(emptyDiscovery ? demoSelection(tenantId).items : []);
    setExtraDemo([]);
    setVisible(DISCOVERY_BATCH_SIZE);
    setIsSearch(search);
    setNotice(null);
    setLoading(null);
  }

  async function fetchBatch(
    filters: LookupSearchFilters,
    append: boolean,
    search: boolean,
  ) {
    if (append && busy.current) return;
    const id = ++generation.current;
    busy.current = true;
    lastRequest.current = { filters, append, search };
    setLoading(append ? "more" : "initial");
    setNotice(null);
    setExtraDemo([]);
    const beforeRequest = snapshotRef.current;
    let working = append ? snapshotRef.current : null;
    const targetCount = append
      ? visible + DISCOVERY_BATCH_SIZE
      : DISCOVERY_BATCH_SIZE;
    let received = false;
    try {
      const paused = discoveryCooldown();
      if (paused) throw paused;
      let offset = append ? (working?.result.nextOffset ?? 0) : 0;
      // The provider fixes pages at 10. Buffer surplus records for 12-card UI batches.
      while ((working?.result.creators.length ?? 0) < targetCount) {
        const response = await fetch("/api/creator-lookup/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...filters, offset }),
          cache: "no-store",
        });
        const data = await response.json();
        if (id !== generation.current) return;
        if (!response.ok)
          throw {
            error: data.error || "Creator search is temporarily unavailable.",
            code:
              data.code ||
              (response.status === 402
                ? "usage_pricing_required"
                : "unavailable"),
            retryAt: data.retryAt,
          } satisfies LookupSearchError;
        const result = data as LookupSearchResult;
        const combined = [
          ...(working?.result.creators ?? []),
          ...result.creators,
        ];
        const unique = combined.filter(
          (c, index) => combined.findIndex((v) => v.id === c.id) === index,
        );
        const nextOffset =
          result.creators.length &&
          result.nextOffset !== null &&
          result.nextOffset > offset &&
          result.nextOffset <= 490 &&
          result.nextOffset < result.total
            ? result.nextOffset
            : null;
        working = {
          tenantId,
          filters,
          savedAt: Date.now(),
          result: { ...result, creators: unique, nextOffset },
        };
        received = true;
        snapshotRef.current = working;
        setSnapshot(working);
        saveDiscovery(working);
        saveDiscoveryCooldown();
        setDemo([]);
        setExtraDemo([]);
        setSource("live");
        setIsSearch(search);
        setVisible(targetCount);
        if (nextOffset === null) break;
        offset = nextOffset;
      }
      if (!search && !working?.result.creators.length) {
        snapshotRef.current = null;
        setSnapshot(null);
        setDemo(demoSelection(tenantId).items);
        setVisible(DISCOVERY_BATCH_SIZE);
        setSource("demo");
      }
    } catch (cause) {
      if (id !== generation.current) return;
      const issue: LookupSearchError =
        cause && typeof cause === "object" && "code" in cause
          ? (cause as LookupSearchError)
          : {
              code: "unavailable",
              error:
                "Creator search is temporarily unavailable. You can keep exploring the profiles shown.",
            };
      if (issue.retryAt) saveDiscoveryCooldown(issue);
      const sameQuery =
        !!beforeRequest &&
        filtersKey(beforeRequest.filters) === filtersKey(filters);
      if (
        !append &&
        received &&
        beforeRequest &&
        sameQuery &&
        beforeRequest.result.creators.length >
          (working?.result.creators.length ?? 0)
      ) {
        snapshotRef.current = beforeRequest;
        setSnapshot(beforeRequest);
        saveDiscovery(beforeRequest);
        received = false;
      }
      const previous =
        append || received || sameQuery ? snapshotRef.current : null;
      if (previous?.result.creators.length) {
        if (received) lastRequest.current = { filters, append: true, search };
        // Preserve results for the same query; unrelated searches use matching demo profiles.
        setSource(received ? "live" : "saved");
        if (!append && !received) setIsSearch(false);
        setVisible(previous.result.creators.length);
        const liveIds = new Set(previous.result.creators.map((c) => c.id));
        setExtraDemo(
          demoSelection(tenantId).items.filter((c) => !liveIds.has(c.id)),
        );
        setNotice({ ...issue, position: "bottom" });
      } else {
        const fallback = demoSelection(tenantId, search ? filters : undefined);
        setSnapshot(null);
        snapshotRef.current = null;
        setDemo(fallback.items);
        setExtraDemo([]);
        setVisible(DISCOVERY_BATCH_SIZE);
        setSource("demo");
        setIsSearch(search && fallback.matched);
        setNotice({
          ...issue,
          error:
            issue.error +
            (search && !fallback.matched
              ? " Showing suggested demo profiles; these are not matches for your search."
              : ""),
          position: "bottom",
        });
      }
    } finally {
      if (id === generation.current) {
        busy.current = false;
        setLoading(null);
      }
    }
  }

  function search(input: LookupSearchFilters) {
    const filters = normalizeFilters(input);
    writeDraft(lastSearchKey(tenantId), filters);
    started.current = true;
    ++generation.current;
    busy.current = false;
    const cached = restoreDiscovery(tenantId, filters);
    if (cached) {
      applySnapshot(cached, true);
      return;
    }
    fetchBatch(filters, false, true);
  }

  useEffect(() => {
    if (!enabled || started.current) return;
    started.current = true;
    // Migrate old session results without spending quota or replacing the initial demo.
    restoreDiscovery(tenantId);
    const last = lastSearch(tenantId);
    if (last) {
      applySnapshot(last.snapshot, true);
      // Everything already loaded, so the page keeps its length and scroll position.
      setVisible(Math.max(DISCOVERY_BATCH_SIZE, last.snapshot.result.creators.length));
      updateQuery(
        { search: last.filters.keyword || null, platform: last.filters.platform },
        "replace",
      );
      return;
    }
    setDemo(demoSelection(tenantId).items);
    setSource("demo");
    setLoading(null);
  }, [enabled, tenantId]);

  const all = snapshot ? snapshot.result.creators.map(fromLookup) : demo;
  const hasMore =
    extraDemo.length === 0 &&
    (visible < all.length ||
      (!notice && snapshot?.result.nextOffset !== null && !!snapshot));
  function loadMore() {
    if (busy.current) return;
    const targetCount = visible + DISCOVERY_BATCH_SIZE;
    if (
      snapshot &&
      !notice &&
      snapshot.result.nextOffset !== null &&
      all.length < targetCount
    )
      fetchBatch(snapshot.filters, true, isSearch);
    else if (visible < all.length) setVisible(targetCount);
  }
  function retry() {
    const request = lastRequest.current;
    fetchBatch(request.filters, request.append, request.search);
  }
  function refresh() {
    fetchBatch(snapshot?.filters ?? browseFilters, false, isSearch);
  }

  return {
    items: all.slice(0, visible),
    extraDemo,
    source,
    isSearch,
    loading,
    notice,
    hasMore,
    total: snapshot?.result.total ?? demo.length,
    filters: snapshot?.filters,
    search,
    loadMore,
    retry,
    refresh,
  };
}
