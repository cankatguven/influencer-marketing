"use client";

import { creatorLocation } from "@/features/creators/creator-location";
import { Badge, Button, Empty, Icon } from "@/components/ui";
import { compact, type Creator } from "@/lib/model";
import { useStore } from "@/lib/store";
import { findDiscoveredCreator } from "@/infrastructure/creator-discovery-cache";
import { savedAnalysis, savedEnrichment, savedPosts } from "@/infrastructure/creator-profile-cache";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { profileFee } from "@/features/campaigns/fee-suggestion";
import { creatorActivity } from "./creator-activity";
import { creatorDirectory, fromLookup } from "./creator-directory";
import type { CreatorEnrichment } from "./creator-enrichment-types";
import { AudiencePanel, BrandsPanel, GrowthPanel, InsightsPreview, languageName } from "./creator-insights";
import {
  enrichKey,
  inFlight,
  loadAnalysis,
  loadEnrichment,
  loadPosts,
  lookupRef,
  type Failure,
  type Ref,
} from "./creator-profile-data";
import type {
  LookupContentAnalysis,
  LookupPlatform,
  LookupPost,
  LookupPostsResult,
} from "./creator-lookup-types";
import { CreatorPortrait, engagementLabel, verifiedLabel } from "./creator-results";
import { prepareSimilarSearch } from "./discovery-filter-panel";

type Load<T> =
  | { state: "idle" | "loading" }
  | { state: "ready"; data: T; savedAt?: number }
  | { state: "error"; error: string; code?: string };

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
  onlyfans: "OnlyFans",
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

/** The provider's copy of a profile photo stops working a day after it was read. */
const PICTURE_AGE = 23 * 60 * 60 * 1000;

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

function sentenceCase(value: string | null) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : null;
}

function creditNote(cost: number) {
  if (cost <= 0) return "No credit was needed.";
  return cost === 1 ? "1 credit used." : `${Number(cost.toFixed(2))} credits used.`;
}

function money({ min, max, currency }: NonNullable<CreatorEnrichment["income"]>) {
  const format = (value: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value);
  return min === max ? format(min) : `${format(min)}–${format(max).replace(/^\D+/, "")}`;
}

const emailNotes: Record<string, string> = {
  valid: "Checked and deliverable",
  unknown: "Not checked yet",
};
const emailTypes: Record<string, string> = {
  business_email: "business address",
  personal_email: "personal address",
  role_based_email: "shared team address",
};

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
  const [enrichment, setEnrichment] = useState<Load<CreatorEnrichment>>({ state: "idle" });
  /** Which unlock button asked; the question appears where it was asked. */
  const [confirming, setConfirming] = useState<"preview" | "contact" | null>(null);
  /** A full profile saved before newer fields were added; refreshing it shows them. */
  const [outdated, setOutdated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  const known = creatorDirectory(tenant).find((c) => c.id === id) ?? null;
  const creator = known ?? discovered;
  const isLive = !!ref && (creator?.source === "lookup" || !creator);

  /** Shows a full profile as soon as it arrives; it is saved even if nobody waits for it. */
  async function showEnrichment(creatorRef: Ref) {
    setEnrichment({ state: "loading" });
    try {
      const data = await loadEnrichment(id, creatorRef);
      if (mounted.current) setEnrichment({ state: "ready", data: data.profile, savedAt: Date.now() });
      return data;
    } catch (cause) {
      const failure = cause as Failure;
      if (mounted.current) setEnrichment({ state: "error", error: failure.error, code: failure.code });
      throw cause;
    }
  }

  // Browser-only sources: saved discovery results and a full profile paid for before.
  useEffect(() => {
    mounted.current = true;
    setConfirming(null);
    const found = findDiscoveredCreator(id);
    if (found) setDiscovered(fromLookup(found));
    const saved = savedEnrichment(id);
    setOutdated(!!saved?.outdated);
    if (saved) {
      setEnrichment({ state: "ready", data: saved.data, savedAt: saved.savedAt });
      // A complete copy on the server brings the newer fields without asking the provider.
      if (saved.outdated && ref)
        loadEnrichment(id, ref, "cached")
          .then((data) => {
            if (!mounted.current || data.outdated) return;
            setEnrichment({ state: "ready", data: data.profile, savedAt: saved.savedAt });
            setOutdated(false);
          })
          .catch(() => {});
    }
    // An unlock started before leaving the page is still running: join it.
    else if (ref && inFlight.has(enrichKey(id))) showEnrichment(ref).catch(() => {});
    else setEnrichment({ state: "idle" });
    return () => {
      mounted.current = false;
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

  async function unlockProfile() {
    if (!ref) return;
    setConfirming(null);
    try {
      const data = await showEnrichment(ref);
      toast(`Full profile for @${ref.handle} unlocked. ${creditNote(data.cost)}`);
    } catch {
      // The page shows the reason; elsewhere in the app a short note is enough.
      if (!mounted.current) toast(`The full profile for @${ref.handle} could not be loaded.`);
    }
  }

  /** Asks for the profile again, for what an old copy lacks. Free within 30 days of the unlock. */
  async function refreshProfile() {
    if (!ref || refreshing) return;
    setRefreshing(true);
    try {
      const data = await loadEnrichment(id, ref, "refresh");
      if (mounted.current) {
        setEnrichment({ state: "ready", data: data.profile, savedAt: Date.now() });
        setOutdated(!!data.outdated);
      }
      toast(`Full profile for @${ref.handle} refreshed. ${creditNote(data.cost)}`);
    } catch (cause) {
      toast((cause as Failure).error || `The full profile for @${ref.handle} could not be refreshed.`);
    } finally {
      if (mounted.current) setRefreshing(false);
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
  const full = enrichment.state === "ready" ? enrichment.data : null;
  const metrics = posts.state === "ready" ? posts.data.metrics : null;
  const activity = posts.state === "ready" ? creatorActivity(posts.data.posts) : null;
  const sampled = posts.state === "ready" ? posts.data.posts.length : 0;

  const handle = creator?.handle ?? ref!.handle;
  const name = creator?.name ?? full?.name ?? insight?.profile?.fullName ?? "@" + handle;
  const platform =
    creator?.platform ??
    { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" }[ref!.platform];
  const location =
    (creator && creatorLocation(creator)) || full?.location || insight?.profile?.location || "";
  const bio = creator?.bio || full?.bio || insight?.profile?.bio;
  const followers = creator?.followers ?? full?.followers ?? insight?.profile?.followers ?? null;
  const engagement =
    creator && engagementLabel(creator) !== "—"
      ? engagementLabel(creator)
      : full?.engagement != null
        ? `${Number(full.engagement.toFixed(2))}%`
        : "—";
  const medianViews = metrics?.medianViews ?? full?.medianViews ?? null;
  // Waits for the posts, so the figure does not change while it is being read.
  const fee =
    ref && full && postsSettled
      ? profileFee({ views: medianViews, followers: followers ?? 0 }, ref.platform)
      : null;
  const niche = full?.niches[0];
  const verified = creator?.lookupVerified ?? full?.verified ?? null;
  const band = insight?.followerBand;
  const captionLanguage = posts.state === "ready" ? languageName(posts.data.language ?? null) : null;
  const hashtags = insight?.hashtags.length
    ? insight.hashtags
    : (full?.hashtags ?? []);
  const shortlisted = tenant.shortlist.includes(id);
  const figure = (value: number | null | undefined) => (value != null ? compact(value) : "—");
  const stats: [string, string][] = [
    ["Followers", figure(followers)],
    ["Engagement", engagement],
    ["Avg. views", figure(metrics?.avgViews ?? full?.avgViews)],
    ["Avg. likes", figure(metrics?.avgLikes ?? full?.avgLikes)],
    ["Avg. comments", figure(metrics?.avgComments ?? full?.avgComments)],
  ];
  const photo =
    !creator && full?.picture && enrichment.state === "ready" && Date.now() - (enrichment.savedAt ?? 0) < PICTURE_AGE
      ? full.picture
      : null;
  const notFound = enrichment.state === "error" && enrichment.code === "creator_not_found";

  /** An unlock button, the question before a credit is spent, or the wait after it. */
  function unlockControl(where: "preview" | "contact") {
    if (!ref) return null;
    if (enrichment.state === "loading")
      return where === "contact" ? (
        <div className="profile-unlocking" role="status">
          <span className="skeleton-block" />
          <span className="skeleton-block" />
          <span className="skeleton-block" />
          <p>Loading the full profile. You can keep browsing, it will be saved here.</p>
        </div>
      ) : (
        <p className="profile-enriching" role="status">
          <Icon name="LoaderCircle" size={14} className="profile-spin" />
          Reading audience, growth and brand data…
        </p>
      );
    const question =
      confirming === where ? (
        <div className="profile-confirm">
          <span>Use 1 credit?</span>
          <Button variant="secondary" size="sm" onClick={() => setConfirming(null)}>
            Cancel
          </Button>
          <Button size="sm" onClick={unlockProfile}>
            Unlock
          </Button>
        </div>
      ) : (
        <Button
          variant={where === "preview" ? "primary" : "secondary"}
          className={where === "contact" ? "full-width" : undefined}
          icon="Lock"
          disabled={notFound}
          onClick={() => setConfirming(where)}
        >
          Unlock full profile
        </Button>
      );
    // A refusal shows beside both buttons, so it is seen wherever the unlock was asked for.
    return (
      <>
        {enrichment.state === "error" && (
          <p className="profile-error" role={where === "contact" ? "alert" : undefined}>
            {enrichment.error}
          </p>
        )}
        {question}
      </>
    );
  }

  const places = full
    ? [
        { platform: ref!.platform as string, handle, url: creator?.profileUrl || accountUrl[ref!.platform](handle) },
        ...full.accounts,
      ]
    : [];

  return (
    <div className="creator-profile-page">
      <Link className="text-link profile-back" href="/creators">
        <Icon name="ArrowLeft" size={14} /> Back to creators
      </Link>

      <section className="profile-hero">
        <div className="profile-hero-photo">
          {creator ? (
            <CreatorPortrait creator={creator} />
          ) : photo ? (
            <img src={photo} alt={name} referrerPolicy="no-referrer" />
          ) : (
            <span className="lookup-card-avatar" aria-hidden="true">
              {handle.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
        <div className="profile-hero-body">
          <div className="profile-hero-badges">
            {!isLive && <Badge tone="neutral">Demo profile</Badge>}
            {verified && (
              <Badge tone="neutral">
                <Icon name="CheckCircle2" size={13} /> Verified
              </Badge>
            )}
            {niche && <Badge tone="neutral">{niche.label}</Badge>}
            {full && (
              <Badge tone="neutral">
                <Icon name="Check" size={13} /> Full profile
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
            {(creator?.profileUrl || ref) && (
              <a
                className="text-link"
                href={creator?.profileUrl || accountUrl[ref!.platform](handle)}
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

          {ref && full && (
            <>
              <AudiencePanel profile={full} />
              <GrowthPanel
                profile={full}
                followers={followers}
                latestPost={activity?.latest != null ? new Date(activity.latest).toISOString() : null}
                typicalViews={medianViews}
              />
              <BrandsPanel profile={full} workspace={tenant.name} />
            </>
          )}
          {ref && !full && <InsightsPreview>{unlockControl("preview")}</InsightsPreview>}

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
              ) : analysis.state === "error" && !hashtags.length ? (
                <p className="profile-muted">{analysis.error}</p>
              ) : hashtags.length || insight?.terms.length ? (
                <div className="profile-signal-groups">
                  <Signals
                    title="Top hashtags"
                    prefix="#"
                    items={hashtags.map((h) => ({ label: h.tag, count: h.count }))}
                  />
                  <Signals
                    title="Frequent terms"
                    items={(insight?.terms ?? []).map((t) => ({ label: t.term, count: t.count }))}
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
        </div>

        <aside className="profile-side">
          <section className="profile-panel">
            <header>
              <h2>Contact</h2>
              {full && enrichment.state === "ready" && <span>Unlocked {formatDate(enrichment.savedAt)}</span>}
            </header>
            {!ref ? (
              <p className="profile-muted">
                Demo creators are contacted through campaign invitations.
              </p>
            ) : full ? (
              <div className="profile-unlocked">
                <dl className="profile-facts">
                  {full.name && full.name !== name && <Fact label="Full name">{full.name}</Fact>}
                  <Fact label="Email">
                    {full.email ? (
                      <span className="profile-stack">
                        <ContactLine
                          href={`mailto:${full.email}`}
                          value={full.email}
                          onCopied={() => toast("Email address copied.")}
                        />
                        {(emailNotes[full.emailStatus ?? ""] || full.emailType) && (
                          <small className="profile-email-note">
                            {[emailNotes[full.emailStatus ?? ""], full.emailType && emailTypes[full.emailType]]
                              .filter(Boolean)
                              .join(" · ")
                              .replace(/^./, (c) => c.toUpperCase())}
                          </small>
                        )}
                      </span>
                    ) : full.emailStatus === "invalid" ? (
                      "Failed the delivery check"
                    ) : (
                      "Not available"
                    )}
                  </Fact>
                  {full.phone && (
                    <Fact label="Phone">
                      <ContactLine
                        href={`tel:${full.phone.replace(/[^\d+]/g, "")}`}
                        value={full.phone}
                        onCopied={() => toast("Phone number copied.")}
                      />
                    </Fact>
                  )}
                  {location && <Fact label="Location">{location}</Fact>}
                  {full.gender && <Fact label="Gender">{sentenceCase(full.gender)}</Fact>}
                  {full.age && <Fact label="Age">{full.age.min}–{full.age.max}</Fact>}
                  {full.language && <Fact label="Language">{languageName(full.language)}</Fact>}
                  {fee && <Fact label={`Estimated fee · ${fee.work}`}>{fee.range ?? "On request"}</Fact>}
                  {full.income && <Fact label="Estimated earnings · 90 days">{money(full.income)}</Fact>}
                </dl>
                {fee && (
                  <p className="profile-muted profile-fee-note">
                    {fee.range
                      ? `Our estimate from ${medianViews != null ? "typical views" : "the follower count"} at German market prices. The creator sets the final fee.`
                      : "At this reach, fees are agreed individually."}
                  </p>
                )}
                <div className="profile-linked">
                  <h3>Where to find them</h3>
                  <ul className="profile-links">
                    {places.map((account) => (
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
                    ))}
                    {full.links.map((url) => {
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
                  {formatDate(full.refreshedAt) &&
                    ` Data refreshed by the provider on ${formatDate(full.refreshedAt)}.`}
                </p>
                {outdated && (
                  <div className="profile-outdated">
                    <p className="profile-muted">
                      Saved before newer details were added. Refresh to see them; the provider does not
                      charge again within 30 days of the unlock.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon="RefreshCw"
                      disabled={refreshing}
                      onClick={refreshProfile}
                    >
                      {refreshing ? "Refreshing…" : "Refresh profile"}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {enrichment.state !== "loading" && (
                  <>
                    <ul className="profile-locked">
                      <li>
                        <Icon name="Mail" size={14} />
                        Checked email address
                        <Icon name="Lock" size={12} />
                      </li>
                      <li>
                        <Icon name="Link2" size={14} />
                        Phone and linked accounts
                        <Icon name="Lock" size={12} />
                      </li>
                      <li>
                        <Icon name="UsersRound" size={14} />
                        Audience, growth and brands
                        <Icon name="Lock" size={12} />
                      </li>
                    </ul>
                    <p className="profile-muted">
                      From the creator&apos;s public profiles, when they share them. Uses 1 credit; opening
                      the profile again is free.
                    </p>
                  </>
                )}
                {unlockControl("contact")}
              </>
            )}
          </section>

          <section className="profile-panel">
            <header>
              <h2>Profile</h2>
            </header>
            <dl className="profile-facts">
              <Fact label="Platform">{platform}</Fact>
              {location && !full && <Fact label="Location">{location}</Fact>}
              {full?.accountType && <Fact label="Account type">{sentenceCase(full.accountType)}</Fact>}
              {full?.following != null && <Fact label="Following">{compact(full.following)}</Fact>}
              {full &&
                (
                  [
                    ["Private account", full.flags.private],
                    ["Business account", full.flags.business],
                    ["Video creator", full.flags.videoCreator],
                    ["Streamer", full.flags.streamer],
                  ] as [string, boolean | null][]
                )
                  .filter(([, value]) => value != null)
                  .map(([label, value]) => (
                    <Fact key={label} label={label}>
                      {value ? "Yes" : "No"}
                    </Fact>
                  ))}
              {niche && (
                <Fact label="Niche">{[niche.label, niche.sub[0]?.label].filter(Boolean).join(" · ")}</Fact>
              )}
              {full?.category && <Fact label="Category">{full.category}</Fact>}
              {band && (
                <Fact label="Size band">
                  {compact(band.min)}–{compact(band.max)}
                </Fact>
              )}
              {creator && verifiedLabel(creator) !== "—" ? (
                <Fact label="Platform verified">{verifiedLabel(creator)}</Fact>
              ) : (
                full?.verified != null && <Fact label="Platform verified">{full.verified ? "Yes" : "No"}</Fact>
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
              {medianViews != null && <Fact label="Median views">{compact(medianViews)}</Fact>}
              {(metrics?.medianLikes ?? full?.medianLikes) != null && (
                <Fact label="Median likes">{compact((metrics?.medianLikes ?? full?.medianLikes)!)}</Fact>
              )}
              {(metrics?.medianComments ?? full?.medianComments) != null && (
                <Fact label="Median comments">
                  {compact((metrics?.medianComments ?? full?.medianComments)!)}
                </Fact>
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
