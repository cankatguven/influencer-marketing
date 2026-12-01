"use client";

import { useSearchParams } from "next/navigation";

type HistoryMode = "push" | "replace";

/** One history entry per meaningful transition; batch related changes together. */
export function updateQuery(
  changes: Record<string, string | null>,
  mode: HistoryMode = "push",
) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  if (url.href === window.location.href) return;
  // Next integrates the native history API with useSearchParams and Back/Forward.
  window.history[mode === "push" ? "pushState" : "replaceState"](
    null,
    "",
    url.pathname + url.search + url.hash,
  );
}

export function useQueryState(
  key: string,
  fallback: string,
  options: { values?: readonly string[]; mode?: HistoryMode } = {},
): readonly [string, (value: string) => void] {
  const params = useSearchParams();
  const raw = params.get(key);
  const value =
    raw !== null && (!options.values || options.values.includes(raw))
      ? raw
      : fallback;
  return [value, (next) => updateQuery({ [key]: next }, options.mode)];
}

/** Preserve existing campaign/creator deep links without one-time mount effects. */
export function useConversationSelection() {
  const params = useSearchParams();
  const campaign = params.get("campaign");
  const creator = params.get("creator");
  const selected = campaign && creator ? `${campaign}:${creator}` : "";
  return [
    selected,
    (value: string) => {
      const [campaign, creator] = value.split(":");
      updateQuery({ campaign: campaign || null, creator: creator || null });
    },
  ] as const;
}
