"use client";

import { countryName, creatorLocation } from "@/features/creators/creator-location";
import { Badge, Button, Empty, Icon } from "@/components/ui";
import { compact, type Creator } from "@/lib/model";
import { useStore } from "@/lib/store";
import { findDiscoveredCreator } from "@/infrastructure/creator-discovery-cache";
import {
  saveContact,
  savedAnalysis,
  savedContact,
  savedDetails,
  saveDetails,
  savedPosts,
} from "@/infrastructure/creator-profile-cache";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { profileFee } from "@/features/campaigns/fee-suggestion";
import { creatorActivity } from "./creator-activity";
import { creatorDirectory, fromLookup } from "./creator-directory";
import {
  inFlight,
  loadAnalysis,
  loadPosts,
  lookupRef,
  once,
  post,
  type Failure,
  type Ref,
} from "./creator-profile-data";
import type {
  LookupContactResult,
  LookupContentAnalysis,
  LookupPlatform,
  LookupPost,
  LookupPostsResult,
  LookupProfileDetails,
  LookupUnlocked,
} from "./creator-lookup-types";
import {
  CreatorPortrait,
  engagementLabel,
  verifiedLabel,
} from "./creator-results";
import { prepareSimilarSearch } from "./discovery-filter-panel";

type Load<T> =
  | { state: "idle" | "loading" }
  | { state: "ready"; data: T; savedAt?: number }
  | { state: "error"; error: string; code?: string };
type Details = Extract<LookupProfileDetails, { status: "complete" }>;

const platformNames: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  twitter: "X",
  x: "X",
  twitch: "Twitch",
  threads: "Threads",
  facebook: "Facebook",
  snapchat: "Snapchat",
  pinterest: "Pinterest",
  linkedin: "LinkedIn",
};
const platformIcons: Record<string, string> = {
  instagram: "Instagram",
  youtube: "Youtube",
  tiktok: "Music2",
};

const accountUrl: Record<LookupPlatform, (handle: string) => string> = {
  instagram: (handle) => `https://www.instagram.com/${handle}`,
  tiktok: (handle) => `https://www.tiktok.com/@${handle}`,
  youtube: (handle) => `https://www.youtube.com/@${handle}`,
};

function platformName(key: string) {
  return platformNames[key] ?? key.replace(/^./, (c) => c.toUpperCase());
}

function formatDate(value: string | number | null | undefined) {
  if (value == null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function languageName(code: string | null) {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function sentenceCase(value: string | null) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : null;
}

/** Links people know by name, so a row reads "WhatsApp channel" and not a long address. */
const knownLinks: [pattern: RegExp, name: string, icon: string][] = [
  [/^whatsapp\.com\/channel\//, "WhatsApp channel", "MessageSquare"],
  [/^(wa\.me|(api\.|chat\.)?whatsapp\.com)\//, "WhatsApp", "MessageSquare"],
  [/^(t\.me|telegram\.me)\//, "Telegram", "MessageSquare"],
  [/^(linktr\.ee|beacons\.ai|bio\.link|lnk\.bio|linkin\.bio)\//, "All links", "Link2"],
  [/^(m\.)?youtube\.com\//, "YouTube", "Youtube"],
  [/^instagram\.com\//, "Instagram", "Instagram"],
  [/^tiktok\.com\//, "TikTok", "Music2"],
  [/^threads\.(net|com)\//, "Threads", "Globe"],
  [/^(m\.)?facebook\.com\//, "Facebook", "Globe"],
  [/^(twitter|x)\.com\//, "X", "Globe"],
];

function describeLink(url: string) {
  const { hostname, pathname } = new URL(url);
  const address = hostname.replace(/^www\./, "") + pathname;
  const [, name, icon] = knownLinks.find(([pattern]) => pattern.test(address)) ?? [null, "Website", "Globe"];
  const account = pathname.match(/^\/(@[^/]+)/)?.[1];
  // The end of a channel address is only an id.
  const text = name === "WhatsApp channel" ? "Open channel" : (account ?? address.replace(/\/$/, ""));
  return { name, icon, text };
}

/** The provider keeps adding details for about a minute after an unlock. */
const ENRICHED_AFTER = 60_000;
/** When to look again after an unlock. Nothing on the page waits for these reads. */
const CHECKS = [4_000, 10_000, 20_000, 35_000, ENRICHED_AFTER];
/** A finished record always names at least the creator's own account. */
const finished = (details: Details) => details.accounts.length > 0;
/** How long a record that could only be read in part is left alone. */
const PARTIAL_AGE = 10 * 60_000;
/** Already shown as accounts, links and emails, or internal ids. */
const REPEATED_FIELD = /^All (usernames|platform ids|profile links|profile emails)\b/i;

/** A later read can come back thinner than an earlier one; what was found stays. */
function mergeDetails(before: LookupProfileDetails | undefined, next: Details): Details {
  if (before?.status !== "complete") return next;
  const merged = { ...next } as Record<string, unknown>;
  for (const [key, old] of Object.entries(before)) {
    const value = merged[key];
    if (value == null || (Array.isArray(value) && !value.length)) merged[key] = old;
  }
  return merged as Details;
}

/** Reads what an unlocked creator's record holds. Free; null when it is not ready. */
const loadDetails = (id: string, ref: Ref, historyId: string) =>
  once("details:" + id, () =>
    post<LookupProfileDetails>("/api/creator-lookup/details", { ...ref, historyId }).then(
      (data) => {
        if (data.status !== "complete") return null;
        const details = mergeDetails(savedDetails(id)?.data, data);
        saveDetails(id, details);
        return details;
      },
    ),
  ).catch(() => null);

/**
 * An unlock keeps running when the page is left, and a profile opened meanwhile joins it.
 * Saved at once: it is paid for, even if nobody is looking any more.
 */
const unlockKey = (id: string) => "contact:" + id;
const unlock = (id: string, ref: Ref) =>
  once(unlockKey(id), () =>
    post<LookupContactResult>("/api/creator-lookup/contact", ref).then((data) => {
      saveContact(id, data);
      return data;
    }),
  );

/** The list of unlocked creators is read once and shared by every profile opened meanwhile. */
const UNLOCKED_AGE = 5 * 60_000;
let unlockedList: { at: number; creators: LookupUnlocked["creators"] } | null = null;
async function findUnlocked(id: string) {
  if (!unlockedList || Date.now() - unlockedList.at > UNLOCKED_AGE)
    unlockedList = await once("unlocked", async () => {
      const response = await fetch("/api/creator-lookup/unlocked", {
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("Unlocked creators could not be read.");
      const data = (await response.json()) as LookupUnlocked;
      return { at: Date.now(), creators: data.creators ?? {} };
    });
  return unlockedList.creators[id.toLowerCase()] ?? null;
}

/**
 * A creator someone on this account unlocked before, for example on another device.
 * Free. Null when there is none or it cannot be read; unlocking then works as usual.
 */
async function restoreUnlocked(id: string, ref: Ref) {
  const found = await findUnlocked(id).catch(() => null);
  if (!found) return null;
  const details = await loadDetails(id, ref, found.historyId);
  if (!details?.emails.length) return null;
  const contact: LookupContactResult = {
    fullName: details.fullName,
    email: details.emails[0],
    totalAudience: details.totalAudience,
    country: details.country,
    charged: false,
    alreadyOwned: true,
    historyId: found.historyId,
    enrichmentRunning: Date.now() - found.unlockedAt < ENRICHED_AFTER,
  };
  saveContact(id, contact, found.unlockedAt);
  return { contact, details, savedAt: found.unlockedAt };
}

/** A contact detail to use right away: open it, or copy it into another tool. */
function ContactLine({ href, value, onCopied }: { href: string; value: string; onCopied: () => void }) {
  return (
    <span className="profile-contact-line">
      <a href={href}>{value}</a>
      <button
        type="button"
        aria-label={`Copy ${value}`}
        title="Copy"
        onClick={() => navigator.clipboard?.writeText(value).then(onCopied, () => {})}
      >
        <Icon name="Copy" size={13} />
      </button>
    </span>
  );
}

function PostCard({ item, top }: { item: LookupPost; top: boolean }) {
  const [broken, setBroken] = useState(false);
  const stats = [
    item.views != null && ["Eye", compact(item.views)],
    item.likes != null && ["Heart", compact(item.likes)],
    item.comments != null && ["MessageSquare", compact(item.comments)],
  ].filter(Boolean) as [string, string][];
  const body = (
    <>
      <div className="profile-post-media">
        {item.thumbnail && !broken ? (
          <img
            src={item.thumbnail}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
          />
        ) : (
          <Icon name="ImageIcon" size={22} />
        )}
        {item.type && <span className="profile-post-type">{item.type}</span>}
        {(top || item.ad) && (
          <span className="profile-post-marks">
            {top && <span className="profile-post-type">Most viewed</span>}
            {item.ad && <span className="profile-post-type">Ad</span>}
          </span>
        )}
      </div>
      <div className="profile-post-body">
        <p>{item.caption || "No caption."}</p>
        <div className="profile-post-stats">
          {stats.map(([icon, value]) => (
            <span key={icon}>
              <Icon name={icon} size={12} />
              {value}
            </span>
          ))}
          {formatDate(item.postedAt) && <time>{formatDate(item.postedAt)}</time>}
        </div>
      </div>
    </>
  );
  return item.url ? (
    <a className="profile-post" href={item.url} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <div className="profile-post">{body}</div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Signals({
  title,
  items,
  prefix = "",
}: {
  title: string;
  items: { label: string; count: number; href?: string }[];
  prefix?: string;
}) {
  if (!items.length) return null;
  return (
    <div className="profile-signals">
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item.label}>
            {item.href ? (
              <a href={item.href} target="_blank" rel="noopener noreferrer">
                {prefix + item.label}
              </a>
            ) : (
              prefix + item.label
            )}
            {/* Only a repeated one says something about the creator's habits. */}
            {item.count > 1 && <span aria-label={`used ${item.count} times`}>{item.count}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CreatorProfilePage({ id }: { id: string }) {
  const { tenant, ready, updateTenant, has, toast } = useStore();
  const router = useRouter();
  const ref = lookupRef(id);
  const [discovered, setDiscovered] = useState<Creator | null>(null);
  const [posts, setPosts] = useState<Load<LookupPostsResult>>({ state: "idle" });
  const [analysis, setAnalysis] = useState<Load<LookupContentAnalysis>>({ state: "idle" });
  const [contact, setContact] = useState<Load<LookupContactResult>>({ state: "idle" });
  const [full, setFull] = useState<Details | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [checking, setChecking] = useState(!!ref);
  const recheckTimer = useRef<number | undefined>(undefined);
  const mounted = useRef(true);

  const known = creatorDirectory(tenant).find((c) => c.id === id) ?? null;
  const creator = known ?? discovered;
  const isLive = !!ref && (creator?.source === "lookup" || !creator);

  /**
   * Reads the unlocked record, then quietly looks again while the provider is still adding
   * to it (`running`) or until a first read succeeds. It ends with the first finished
   * record; what it finds joins the page, and nobody has to wait for it.
   */
  function followDetails(historyId: string, unlockedAt: number, running: boolean, known?: Details) {
    if (!ref) return;
    window.clearTimeout(recheckTimer.current);
    const read = () =>
      loadDetails(id, ref, historyId).then((data) => {
        if (!mounted.current) return;
        if (data) setFull(data);
        next(data ?? known);
      });
    const next = (latest?: Details) => {
      known = latest;
      if (latest && (!running || finished(latest))) return;
      const age = Date.now() - unlockedAt;
      const at = CHECKS.find((check) => check > age);
      if (at !== undefined) recheckTimer.current = window.setTimeout(read, at - age);
    };
    if (known) next(known);
    else read();
  }

  // Browser-only sources: saved discovery results and previously loaded profile data.
  useEffect(() => {
    mounted.current = true;
    let live = true;
    const found = findDiscoveredCreator(id);
    if (found) setDiscovered(fromLookup(found));
    const cachedContact = savedContact(id);
    if (cachedContact)
      setContact({ state: "ready", data: cachedContact, savedAt: cachedContact.savedAt });
    const cachedDetails = savedDetails(id);
    setFull(cachedDetails?.data.status === "complete" ? cachedDetails.data : null);
    if (ref && cachedContact?.historyId) {
      const { historyId, savedAt, enrichmentRunning } = cachedContact;
      const readAt = cachedDetails?.savedAt ?? 0;
      const partial =
        cachedDetails?.data.status === "complete" ? cachedDetails.data.partial : undefined;
      // Read again what was saved too early, only in part, or before all links were kept.
      if (
        partial === undefined ||
        (partial && Date.now() - readAt > PARTIAL_AGE) ||
        (enrichmentRunning && readAt < savedAt + ENRICHED_AFTER)
      )
        followDetails(historyId, savedAt, !!enrichmentRunning);
    }
    if (ref && !cachedContact && inFlight.has(unlockKey(id))) {
      setChecking(false);
      showUnlock(ref).catch(() => {});
    } else if (ref && !cachedContact) {
      setChecking(true);
      restoreUnlocked(id, ref).then((restored) => {
        if (!live) return;
        if (restored) {
          setFull(restored.details);
          setContact({ state: "ready", data: restored.contact, savedAt: restored.savedAt });
          if (restored.contact.enrichmentRunning)
            followDetails(restored.contact.historyId!, restored.savedAt, true, restored.details);
        }
        setChecking(false);
      });
    } else setChecking(false);
    return () => {
      live = false;
      mounted.current = false;
      window.clearTimeout(recheckTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Recent posts are free when stored by the provider, so they load with the page (cached 72h).
  useEffect(() => {
    if (!ref) return;
    const cached = savedPosts(id);
    if (cached) {
      setPosts({ state: "ready", data: cached.data, savedAt: cached.savedAt });
      return;
    }
    let live = true;
    setPosts({ state: "loading" });
    loadPosts(id, ref)
      .then((data) => live && setPosts({ state: "ready", data, savedAt: Date.now() }))
      .catch(
        (cause: Failure) =>
          live && setPosts({ state: "error", error: cause.error, code: cause.code }),
      );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Content insights follow the posts, so a live fetch is not made twice at once.
  const postsSettled = posts.state === "ready" || posts.state === "error";
  useEffect(() => {
    if (!ref || !postsSettled) return;
    const cached = savedAnalysis(id);
    if (cached) {
      setAnalysis({ state: "ready", data: cached.data, savedAt: cached.savedAt });
      return;
    }
    let live = true;
    setAnalysis({ state: "loading" });
    loadAnalysis(id, ref)
      .then((data) => live && setAnalysis({ state: "ready", data, savedAt: Date.now() }))
      .catch(
        (cause: Failure) =>
          live && setAnalysis({ state: "error", error: cause.error, code: cause.code }),
      );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, postsSettled]);

  /** The email shows as soon as it arrives; the rest of the record is added when ready. */
  async function showUnlock(creatorRef: Ref) {
    setContact({ state: "loading" });
    try {
      const data = await unlock(id, creatorRef);
      if (!mounted.current) return data;
      const unlockedAt = Date.now();
      setContact({ state: "ready", data, savedAt: unlockedAt });
      if (data.historyId) followDetails(data.historyId, unlockedAt, !!data.enrichmentRunning);
      return data;
    } catch (cause) {
      const failure = cause as Failure;
      if (mounted.current)
        setContact({ state: "error", error: failure.error, code: failure.code });
      throw cause;
    }
  }

  async function unlockContact() {
    if (!ref) return;
    setConfirming(false);
    try {
      const data = await showUnlock(ref);
      toast(
        `Contact details for @${ref.handle} unlocked. ` +
          (data.charged ? "1 credit used." : "No credit was needed."),
      );
    } catch {
      // The page shows the reason; elsewhere in the app a short note is enough.
      if (!mounted.current) toast(`Contact details for @${ref.handle} could not be unlocked.`);
    }
  }

  function keep(next: Partial<typeof tenant>) {
    if (!creator) return;
    const saved = tenant.lookupCreators ?? [];
    updateTenant(
      {
        ...next,
        lookupCreators:
          creator.source === "lookup" && !saved.some((c) => c.id === creator.id)
            ? [...saved, creator]
            : saved,
      },
      "campaigns",
    );
  }

  if (!ready) return null;
  if (!creator && !ref)
    return (
      <Empty
        title="Creator not found."
        description="This profile is no longer in your workspace."
      />
    );

  const insight = analysis.state === "ready" ? analysis.data : null;
  const contactData = contact.state === "ready" ? contact.data : null;
  const metrics = posts.state === "ready" ? posts.data.metrics : null;
  const activity = posts.state === "ready" ? creatorActivity(posts.data.posts) : null;

  const sampled = posts.state === "ready" ? posts.data.posts.length : 0;

  const handle = creator?.handle ?? ref!.handle;
  const name = creator?.name ?? insight?.profile?.fullName ?? full?.fullName ?? "@" + handle;
  const platform =
    creator?.platform ??
    { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" }[ref!.platform];
  const country = full?.country ?? contactData?.country;
  const unlockedLocation = contactData
    ? [full?.city, full?.state, country && countryName(country)].filter(Boolean).join(", ")
    : "";
  const location =
    unlockedLocation ||
    (creator && creatorLocation(creator)) ||
    insight?.profile?.location ||
    "";
  const bio = creator?.bio || insight?.profile?.bio;
  const followers = creator?.followers ?? insight?.profile?.followers ?? null;
  // Waits for the posts, so the figure does not change while it is being read.
  const fee =
    ref && contactData && postsSettled
      ? profileFee({ views: metrics?.medianViews ?? null, followers: followers ?? 0 }, ref.platform)
      : null;
  const fullName = full?.fullName ?? contactData?.fullName;
  const emails = full?.emails.length ? full.emails : contactData?.email ? [contactData.email] : [];
  const audience = full?.totalAudience ?? contactData?.totalAudience ?? null;
  // With one account this only repeats the followers above.
  const totalAudience = audience != null && audience > (followers ?? 0) * 1.02 ? audience : null;
  const extraFields = full?.fields.filter((field) => !REPEATED_FIELD.test(field.label)) ?? [];
  const band = insight?.followerBand;
  const captionLanguage = posts.state === "ready" ? languageName(posts.data.language ?? null) : null;
  const shortlisted = tenant.shortlist.includes(id);
  const stats: [string, string][] = [
    ["Followers", followers != null ? compact(followers) : "—"],
    ["Engagement", creator ? engagementLabel(creator) : "—"],
    ["Avg. views", metrics?.avgViews != null ? compact(metrics.avgViews) : "—"],
    ["Avg. likes", metrics?.avgLikes != null ? compact(metrics.avgLikes) : "—"],
    ["Avg. comments", metrics?.avgComments != null ? compact(metrics.avgComments) : "—"],
  ];
  const otherAccounts = full?.accounts.filter(
    (account) => !(account.platform === ref?.platform && account.handle.toLowerCase() === handle.toLowerCase()),
  ) ?? [];

  return (
    <div className="creator-profile-page">
      <Link className="text-link profile-back" href="/creators">
        <Icon name="ArrowLeft" size={14} /> Back to creators
      </Link>

      <section className="profile-hero">
        <div className="profile-hero-photo">
          {creator ? (
            <CreatorPortrait creator={creator} />
          ) : (
            <span className="lookup-card-avatar" aria-hidden="true">
              {handle.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
        <div className="profile-hero-body">
          <div className="profile-hero-badges">
            {!isLive && <Badge tone="neutral">Demo profile</Badge>}
            {creator?.lookupVerified && (
              <Badge tone="neutral">
                <Icon name="CheckCircle2" size={13} /> Verified
              </Badge>
            )}
            {full?.niche && <Badge tone="neutral">{full.niche}</Badge>}
            {contactData && (
              <Badge tone="neutral">
                <Icon name="Check" size={13} /> Unlocked
              </Badge>
            )}
          </div>
          <h1>{name}</h1>
          <p className="profile-hero-meta">
            @{handle} · {platform}
            {location && (
              <>
                {" · "}
                <Icon name="MapPin" size={13} /> {location}
              </>
            )}
          </p>
          <p className="profile-hero-bio">{bio || "No bio provided."}</p>
          <div className="profile-hero-actions">
            <Button
              variant="secondary"
              icon={shortlisted ? "Check" : "Bookmark"}
              disabled={!has("campaigns") || !creator}
              onClick={() =>
                keep({
                  shortlist: shortlisted
                    ? tenant.shortlist.filter((v) => v !== id)
                    : [...tenant.shortlist, id],
                })
              }
            >
              {shortlisted ? "Shortlisted" : "Shortlist"}
            </Button>
            <Button
              disabled={!has("campaigns") || !creator}
              onClick={() => {
                keep({});
                router.push("/campaigns/new?creators=" + encodeURIComponent(id));
              }}
            >
              Add to a campaign <Icon name="ArrowRight" size={16} />
            </Button>
            {creator?.profileUrl && (
              <a
                className="text-link"
                href={creator.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on {platform} <Icon name="ArrowUpRight" size={14} />
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="profile-stat-row" aria-label="Key numbers">
        {stats.map(([label, value]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </section>

      <div className="profile-columns">
        <div className="profile-main">
          <section className="profile-panel">
            <header>
              <h2>Recent posts</h2>
              {metrics && <span>Averages from the last {metrics.sampled} posts</span>}
            </header>
            {!ref ? (
              <p className="profile-muted">
                Post insights are not available for demo profiles.
              </p>
            ) : posts.state === "loading" || posts.state === "idle" ? (
              <div className="profile-posts">
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} className="profile-post skeleton-block" />
                ))}
              </div>
            ) : posts.state === "error" ? (
              <p className="profile-muted">{posts.error}</p>
            ) : posts.state === "ready" && posts.data.posts.length ? (
              <div className="profile-posts">
                {posts.data.posts.map((item, index) => (
                  <PostCard key={(item.url ?? "") + index} item={item} top={item === activity?.top} />
                ))}
              </div>
            ) : (
              <p className="profile-muted">No recent posts are available for this creator.</p>
            )}
          </section>

          {ref && (
            <section className="profile-panel" aria-label="Content signals">
              <header>
                <h2>Content signals</h2>
                <span>
                  {sampled > 1 ? `From the last ${sampled} posts and the bio` : "From the bio and recent captions"}
                </span>
              </header>
              {!!activity?.mentions.length && (
                <div className="profile-mentions">
                  <Signals
                    title="Accounts mentioned"
                    prefix="@"
                    items={activity.mentions.map((m) => ({
                      label: m.handle,
                      count: m.count,
                      href: accountUrl[ref.platform](m.handle),
                    }))}
                  />
                </div>
              )}
              {analysis.state === "loading" || analysis.state === "idle" ? (
                <div className="profile-signals-loading" aria-label="Loading content signals">
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className="skeleton-block" />
                  ))}
                </div>
              ) : analysis.state === "error" ? (
                <p className="profile-muted">{analysis.error}</p>
              ) : insight && (insight.hashtags.length || insight.terms.length) ? (
                <div className="profile-signal-groups">
                  <Signals
                    title="Top hashtags"
                    prefix="#"
                    items={insight.hashtags.map((h) => ({ label: h.tag, count: h.count }))}
                  />
                  <Signals
                    title="Frequent terms"
                    items={insight.terms.map((t) => ({ label: t.term, count: t.count }))}
                  />
                </div>
              ) : (
                <p className="profile-muted">
                  {insight?.unavailable ?? "No recurring hashtags or terms were found."}
                </p>
              )}
              <footer className="profile-panel-footer">
                <p className="profile-muted">
                  Find creators whose content and audience resemble @{handle}. Runs one search.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  icon="Sparkles"
                  onClick={() => {
                    prepareSimilarSearch(tenant.id, ref.platform, ref.handle);
                    router.push("/creators?platform=" + ref.platform);
                  }}
                >
                  Find similar creators
                </Button>
              </footer>
            </section>
          )}

          {extraFields.length > 0 && (
            <section className="profile-panel">
              <details className="profile-raw">
                <summary>
                  <span>
                    <strong>Full stored profile</strong>
                    <small>Every detail available for this creator</small>
                  </span>
                  <Icon name="ChevronDown" size={16} />
                </summary>
                <dl className="profile-raw-grid">
                  {extraFields.map((field, index) => (
                    <div key={field.label + index}>
                      <dt>{field.label}</dt>
                      <dd>{field.value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            </section>
          )}
        </div>

        <aside className="profile-side">
          <section className="profile-panel">
            <header>
              <h2>Contact</h2>
              {contactData && contact.state === "ready" && (
                <span>Unlocked {formatDate(contact.savedAt)}</span>
              )}
            </header>
            {!ref ? (
              <p className="profile-muted">
                Demo creators are contacted through campaign invitations.
              </p>
            ) : contactData ? (
              <div className="profile-unlocked">
                <dl className="profile-facts">
                  {fullName && fullName !== name && <Fact label="Full name">{fullName}</Fact>}
                  <Fact label={emails.length > 1 ? "Emails" : "Email"}>
                    {emails.length ? (
                      <span className="profile-stack">
                        {emails.map((email) => (
                          <ContactLine
                            key={email}
                            href={`mailto:${email}`}
                            value={email}
                            onCopied={() => toast("Email address copied.")}
                          />
                        ))}
                      </span>
                    ) : (
                      "Not available"
                    )}
                  </Fact>
                  {full?.phone && (
                    <Fact label="Phone">
                      <ContactLine
                        href={`tel:${full.phone.replace(/[^\d+]/g, "")}`}
                        value={full.phone}
                        onCopied={() => toast("Phone number copied.")}
                      />
                    </Fact>
                  )}
                  {location && <Fact label="Location">{location}</Fact>}
                  {full?.niche && <Fact label="Niche">{full.niche}</Fact>}
                  {full?.gender && <Fact label="Gender">{sentenceCase(full.gender)}</Fact>}
                  {full?.language && <Fact label="Language">{languageName(full.language)}</Fact>}
                  {totalAudience != null && (
                    <Fact label="Audience, all platforms">{compact(totalAudience)}</Fact>
                  )}
                  {full?.totalReach != null && (
                    <Fact label="Total reach">{compact(full.totalReach)}</Fact>
                  )}
                  {fee && <Fact label={`Estimated fee · ${fee.work}`}>{fee.range ?? "On request"}</Fact>}
                </dl>
                {fee && (
                  <p className="profile-muted profile-fee-note">
                    {fee.range
                      ? `Our estimate from ${metrics?.medianViews != null ? "typical views" : "the follower count"} at German market prices. The creator sets the final fee.`
                      : "At this reach, fees are agreed individually."}
                  </p>
                )}
                <div className="profile-linked">
                  <h3>Where to find them</h3>
                  <ul className="profile-links">
                    {[{ platform: ref.platform as string, handle, url: creator?.profileUrl || accountUrl[ref.platform](handle) }, ...otherAccounts].map(
                      (account) => (
                        <li key={account.platform + account.handle}>
                          <Icon name={platformIcons[account.platform] ?? "Globe"} size={14} />
                          <span>{platformName(account.platform)}</span>
                          {account.url ? (
                            <a href={account.url} target="_blank" rel="noopener noreferrer">
                              @{account.handle}
                            </a>
                          ) : (
                            <strong>@{account.handle}</strong>
                          )}
                        </li>
                      ),
                    )}
                    {full?.links.map((url) => {
                      const link = describeLink(url);
                      return (
                        <li key={url}>
                          <Icon name={link.icon} size={14} />
                          <span>{link.name}</span>
                          <a href={url} target="_blank" rel="noopener noreferrer">
                            {link.text}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <p className="profile-muted profile-source">
                  Unlocked for your team. Opening this profile again is free.
                </p>
              </div>
            ) : checking ? (
              <p className="profile-enriching" role="status">
                <Icon name="LoaderCircle" size={14} className="profile-spin" />
                Checking contact details…
              </p>
            ) : (
              <>
                {contact.state !== "loading" && (
                  <>
                    <ul className="profile-locked">
                      <li>
                        <Icon name="Mail" size={14} />
                        Email address
                        <Icon name="Lock" size={12} />
                      </li>
                    </ul>
                    <p className="profile-muted">
                      Plus the country, phone, website and linked accounts when they are public. Uses 1
                      credit, or none if this creator is already unlocked.
                    </p>
                  </>
                )}
                {contact.state === "error" && (
                  <p className="profile-error" role="alert">
                    {contact.error}
                  </p>
                )}
                {contact.state === "loading" ? (
                  <div className="profile-unlocking" role="status">
                    <span className="skeleton-block" />
                    <span className="skeleton-block" />
                    <span className="skeleton-block" />
                    <p>Unlocking. You can keep browsing, it will be saved here.</p>
                  </div>
                ) : confirming ? (
                  <div className="profile-confirm">
                    <span>Use 1 credit?</span>
                    <Button variant="secondary" size="sm" onClick={() => setConfirming(false)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={unlockContact}>
                      Unlock
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    className="full-width"
                    icon="Lock"
                    disabled={contact.state === "error" && contact.code === "no_email"}
                    onClick={() => setConfirming(true)}
                  >
                    Unlock contact details
                  </Button>
                )}
              </>
            )}
          </section>

          <section className="profile-panel">
            <header>
              <h2>Profile</h2>
            </header>
            <dl className="profile-facts">
              <Fact label="Platform">{platform}</Fact>
              {location && !contactData && <Fact label="Location">{location}</Fact>}
              {band && (
                <Fact label="Size band">
                  {compact(band.min)}–{compact(band.max)}
                </Fact>
              )}
              {creator && verifiedLabel(creator) !== "—" && (
                <Fact label="Platform verified">{verifiedLabel(creator)}</Fact>
              )}
              {captionLanguage && <Fact label="Caption language">{captionLanguage}</Fact>}
              {activity?.latest != null && (
                <Fact label="Latest post">{formatDate(activity.latest)}</Fact>
              )}
              {activity?.rhythm && <Fact label="Posting pace">{activity.rhythm}</Fact>}
              {activity?.ads && (
                <Fact label="Labelled as ads">
                  {activity.ads.count} of {activity.ads.of} recent posts
                </Fact>
              )}
              {metrics?.medianViews != null && (
                <Fact label="Median views">{compact(metrics.medianViews)}</Fact>
              )}
              {metrics?.medianLikes != null && (
                <Fact label="Median likes">{compact(metrics.medianLikes)}</Fact>
              )}
              {metrics?.medianComments != null && (
                <Fact label="Median comments">{compact(metrics.medianComments)}</Fact>
              )}
              {creator?.source !== "lookup" && creator && (
                <Fact label="Estimated fee">€{creator.fee.toLocaleString()}</Fact>
              )}
            </dl>
            <p className="profile-muted profile-source">
              {isLive
                ? "Based on public profile information. Collaboration fees are agreed with the creator."
                : "An illustrative creator profile for this demo."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
