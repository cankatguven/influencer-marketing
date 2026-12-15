import type {
  LookupProfileDetails,
  LookupUnlocked,
} from "@/features/creators/creator-lookup-types";
import {
  number,
  parseCreatorRef,
  record,
  safeUrl,
  text,
  uuid,
} from "./creator-lookup-provider";

/**
 * Normalizes what Creator Lookup returns for an unlocked creator: the history row
 * (`get_history_data`, detail full) and the list record (`get_list_creators`).
 */
type Row = Record<string, unknown>;
type Ref = { platform: string; handle: string };

const MAX_FIELDS = 80;
/** The data source is never shown in the UI, including inside free-form profile fields. */
const SOURCE_NAME = /creator[\s_-]*lookup/i;

const profileUrls: Record<string, (handle: string) => string> = {
  instagram: (h) => `https://www.instagram.com/${h}`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  youtube: (h) => `https://www.youtube.com/@${h}`,
  twitter: (h) => `https://x.com/${h}`,
  x: (h) => `https://x.com/${h}`,
  twitch: (h) => `https://www.twitch.tv/${h}`,
  threads: (h) => `https://www.threads.net/@${h}`,
};

function same(a: unknown, b: string) {
  return typeof a === "string" && a.replace(/^@/, "").toLowerCase() === b.toLowerCase();
}

function label(path: string[]) {
  return path
    .map((part) =>
      part
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .trim()
        .replace(/^./, (c) => c.toUpperCase()),
    )
    .join(" · ");
}

/** Flattens the provider's free-form profile into readable label/value rows. */
function flatten(value: unknown, path: string[] = [], out: { label: string; value: string }[] = []) {
  if (out.length >= MAX_FIELDS || path.length > 4 || value == null || value === "") return out;
  if (Array.isArray(value)) {
    if (value.every((item) => item == null || typeof item !== "object")) {
      const joined = value.filter((item) => item != null && item !== "").join(", ");
      if (joined) out.push({ label: label(path), value: joined.slice(0, 240) });
    } else value.slice(0, 5).forEach((item, i) => flatten(item, [...path, String(i + 1)], out));
    return out;
  }
  if (typeof value === "object") {
    for (const [key, item] of Object.entries(value as Record<string, unknown>))
      flatten(item, [...path, key], out);
    return out;
  }
  if (path.length) out.push({ label: label(path), value: String(value).slice(0, 240) });
  return out;
}

/** Stored links often have no scheme: "facebook.com/example". */
function withScheme(value: string) {
  return /^([a-z0-9-]+\.)+[a-z]{2,}\//i.test(value) ? `https://${value}` : value;
}

/** The same page, whatever its "www", query or trailing slash. */
function page(url: string) {
  const { hostname, pathname } = new URL(url);
  return (hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "")).toLowerCase();
}

function collectLinks(value: unknown, out = new Set<string>(), depth = 0) {
  if (depth > 5 || out.size >= 8 || value == null) return out;
  if (typeof value === "string") {
    const url = safeUrl(withScheme(value.trim()));
    if (url && !/cdn|\.(jpe?g|png|webp|gif|mp4|heic)(\?|$)/i.test(url)) out.add(url);
  } else if (Array.isArray(value)) value.forEach((item) => collectLinks(item, out, depth + 1));
  else if (typeof value === "object")
    Object.values(value as Record<string, unknown>).forEach((item) =>
      collectLinks(item, out, depth + 1),
    );
  return out;
}

/** The history row for this creator; a lookup's history holds just that one. */
export function historyRow(creators: unknown, ref: Ref): Row | null {
  const rows = (Array.isArray(creators) ? creators : [])
    .map(record)
    .filter((row): row is Row => row !== null);
  return (
    rows.find((item) => same(item.handle, ref.handle) && same(item.platform, ref.platform)) ??
    rows.find((item) => same(item.handle, ref.handle)) ??
    (rows.length === 1 ? rows[0] : null)
  );
}

/**
 * Single unlocks in the account history, newest first: "@handle lookup" on a platform.
 * A repeated unlock keeps its newest record and the date of the first one.
 */
export function unlockedFromHistory(items: unknown): LookupUnlocked["creators"] {
  const creators: LookupUnlocked["creators"] = {};
  for (const value of Array.isArray(items) ? items : []) {
    const item = record(value);
    if (item?.kind !== "lookup" || item.status !== "SUCCESS") continue;
    const historyId = uuid(item.id);
    const ref = parseCreatorRef({
      platform: item.filters_summary,
      handle: text(item.name)?.match(/^@(\S+) lookup$/)?.[1],
    });
    if (!historyId || !ref) continue;
    const id = `${ref.platform}:${ref.handle.toLowerCase()}`;
    // The provider sends UTC times without a zone.
    const created = text(item.created_at);
    const time = created
      ? Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(created) ? created : created + "Z")
      : NaN;
    const unlockedAt = Number.isNaN(time) ? Date.now() : time;
    const newer = creators[id];
    creators[id] = newer
      ? { ...newer, unlockedAt: Math.min(newer.unlockedAt, unlockedAt) }
      : { historyId, unlockedAt };
  }
  return creators;
}

/** The list record whose stored usernames include this creator's handle. */
export function listRow(creators: unknown, platform: string, handle: string): Row | null {
  return (
    (Array.isArray(creators) ? creators : [])
      .map(record)
      .find((row) => same(record(record(row?.metadata)?.all_usernames)?.[platform], handle)) ?? null
  );
}

export function profileDetails(
  row: Row | null,
  entry: Row | null,
): Extract<LookupProfileDetails, { status: "complete" }> {
  const metadata = row?.raw_metadata ?? entry?.metadata ?? null;
  const usernames = {
    ...(record(record(entry?.metadata)?.all_usernames) ?? {}),
    ...(record(record(row?.raw_metadata)?.all_usernames) ?? {}),
  };
  const accounts = Object.entries(usernames)
    .map(([platform, value]) => {
      const handle = text(value)?.trim().replace(/^@/, "");
      if (!handle) return null;
      const key = platform.toLowerCase();
      return {
        platform: key,
        handle,
        url: profileUrls[key] && /^[A-Za-z0-9._-]{1,64}$/.test(handle) ? profileUrls[key](handle) : null,
      };
    })
    .filter((item) => item !== null);

  const emails = [
    text(row?.email),
    ...(Array.isArray(row?.all_emails) ? row.all_emails.map(text) : []),
    text(entry?.primary_email),
  ].filter((email): email is string => !!email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  const known = new Set(accounts.flatMap(({ url }) => (url ? [page(url)] : [])));

  return {
    status: "complete",
    fullName: text(entry?.full_name) ?? text(row?.name),
    emails: [...new Set(emails.map((email) => email.toLowerCase()))],
    phone: text(entry?.phone),
    gender: text(entry?.gender),
    language: text(entry?.language),
    city: text(row?.city) ?? text(entry?.city),
    state: text(row?.state) ?? text(entry?.state),
    country: text(row?.country) ?? text(entry?.country),
    niche: text(row?.primary_niche),
    totalAudience: number(entry?.total_audience),
    totalReach: number(entry?.total_reach),
    accounts,
    links: [...collectLinks([row?.profile_url, metadata])].filter((url) => {
      const repeated = known.has(page(url)) || SOURCE_NAME.test(url);
      known.add(page(url));
      return !repeated;
    }),
    fields: flatten(metadata).filter(
      (field) => !SOURCE_NAME.test(field.label) && !SOURCE_NAME.test(field.value),
    ),
  };
}
