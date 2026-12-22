"use client";

import { creatorLocation } from "@/features/creators/creator-location";
import { Badge, Button, Empty, Icon } from "@/components/ui";
import { compact, type Creator } from "@/lib/model";
import { useStore } from "@/lib/store";
import { findDiscoveredCreator } from "@/infrastructure/creator-discovery-cache";
import {
  savedClubPosts,
  savedClubProfile,
  savedEnrichment,
} from "@/infrastructure/creator-profile-cache";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { profileFee } from "@/features/campaigns/fee-suggestion";
import { clubFigures } from "./creator-club-figures";
import type { ClubPost, ClubProfile } from "./creator-club-types";
import { creatorDirectory, fromLookup } from "./creator-directory";
import type { CreatorEnrichment } from "./creator-enrichment-types";
import { AudiencePanel, BrandsPanel, GrowthPanel, InsightsPreview, languageName } from "./creator-insights";
import {
  enrichKey,
  inFlight,
  loadClubPosts,
  loadClubProfile,
  loadEnrichment,
  lookupRef,
  type Failure,
  type Ref,
} from "./creator-profile-data";
import type { LookupPlatform } from "./creator-lookup-types";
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

/** What a post card shows; the provider's post is read into this. */
type PostView = {
  url: string | null;
  caption: string | null;
  postedAt: string | null;
  likes: number | null;
  views: number | null;
  comments: number | null;
  type: string | null;
  thumbnail: string | null;
  video?: string | null;
  pinned?: boolean;
  ad?: boolean;
};

function postView(post: ClubPost): PostView {
  return {
    url: post.url,
    caption: post.caption,
    postedAt: post.publishedAt,
    likes: post.likes,
    views: post.views,
    comments: post.comments,
    type: post.type,
    thumbnail: post.image,
    video: post.video,
    pinned: post.pinned,
  };
}

const FIRST_POSTS = 6;

function PostCard({ item, top }: { item: PostView; top: boolean }) {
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
        ) : item.video && !broken ? (
          // Reels come without a still image: the first frame stands in for one.
          <video
            src={item.video + "#t=0.1"}
            muted
            playsInline
            preload="metadata"
            aria-hidden="true"
            onError={() => setBroken(true)}
          />
        ) : (
          <Icon name="ImageIcon" size={22} />
        )}
        {item.type && <span className="profile-post-type">{item.type}</span>}
        {(top || item.ad || item.pinned) && (
          <span className="profile-post-marks">
            {item.pinned && <span className="profile-post-type">Pinned</span>}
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
  const [club, setClub] = useState<Load<ClubProfile>>({ state: "idle" });
  const [clubPosts, setClubPosts] = useState<Load<ClubPost[]>>({ state: "idle" });
  const [enrichment, setEnrichment] = useState<Load<CreatorEnrichment>>({ state: "idle" });
  /** Which unlock button asked; the question appears where it was asked. */
  const [confirming, setConfirming] = useState<"preview" | "contact" | null>(null);
  /** A full profile saved before newer fields were added; refreshing it shows them. */
  const [outdated, setOutdated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  /** A photo address that no longer loads; initials stand in for it. */
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);
  /** Six posts show at first; the rest are already loaded and open on request. */
  const [allPosts, setAllPosts] = useState(false);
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

  // The page opens with influencers.club's public profile and recent posts (0.03 credits
  // each, kept 72 hours here and on the server), asked for side by side.
  useEffect(() => {
    if (!ref) return;
    let live = true;
    const savedProfile = savedClubProfile(id);
    if (savedProfile) setClub({ state: "ready", data: savedProfile.data, savedAt: savedProfile.savedAt });
    else {
      setClub({ state: "loading" });
      loadClubProfile(id, ref)
        .then((data) => live && setClub({ state: "ready", data: data.profile, savedAt: Date.now() }))
        .catch((cause: Failure) => live && setClub({ state: "error", error: cause.error, code: cause.code }));
    }
    const savedPosts = savedClubPosts(id);
    if (savedPosts) setClubPosts({ state: "ready", data: savedPosts.data, savedAt: savedPosts.savedAt });
    else {
      setClubPosts({ state: "loading" });
      loadClubPosts(id, ref)
        .then((data) => live && setClubPosts({ state: "ready", data: data.posts, savedAt: Date.now() }))
        .catch((cause: Failure) => live && setClubPosts({ state: "error", error: cause.error, code: cause.code }));
    }
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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

  const full = enrichment.state === "ready" ? enrichment.data : null;
  const basic = club.state === "ready" ? club.data : null;
  const posts = clubPosts.state === "ready" ? clubPosts.data : [];
  const postsSettled = clubPosts.state === "ready" || clubPosts.state === "error";

  const handle = creator?.handle ?? ref!.handle;
  const platform =
    creator?.platform ??
    { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" }[ref!.platform];
  // A live creator's page shows influencers.club only; the search result just names it.
  const followers = isLive ? (basic?.followers ?? full?.followers ?? null) : (creator?.followers ?? null);
  const figures = isLive ? clubFigures(posts, followers) : null;
  const name = isLive ? (basic?.name ?? full?.name ?? "@" + handle) : creator!.name;
  const location = isLive ? (full?.location ?? basic?.country ?? "") : creatorLocation(creator!) || "";
  const bio = isLive ? (basic?.bio ?? full?.bio) : creator?.bio;
  const percent = (value: number) => `${Number(value.toFixed(2))}%`;
  const engagement = isLive
    ? figures?.engagement != null
      ? percent(figures.engagement)
      : full?.engagement != null
        ? percent(full.engagement)
        : "—"
    : engagementLabel(creator!);
  const medianViews = figures?.medianViews ?? full?.medianViews ?? null;
  // Waits for the posts, so the figure does not change while it is being read.
  const fee =
    ref && full && postsSettled
      ? profileFee({ views: medianViews, followers: followers ?? 0 }, ref.platform)
      : null;
  const niche = full?.niches[0];
  const verified = isLive ? (basic?.verified ?? full?.verified ?? null) : creator?.lookupVerified;
  const shortlisted = tenant.shortlist.includes(id);
  const figure = (value: number | null | undefined) => (value != null ? compact(value) : "—");
  const stats: [string, string][] = isLive
    ? [
        ["Followers", figure(followers)],
        ["Engagement", engagement],
        ["Avg. views", figure(figures?.avgViews ?? full?.avgViews)],
        ["Avg. likes", figure(figures?.avgLikes ?? full?.avgLikes)],
        ["Avg. comments", figure(figures?.avgComments ?? full?.avgComments)],
      ]
    : [
        ["Followers", figure(followers)],
        ["Engagement", engagement],
        ["Avg. views", "—"],
        ["Avg. likes", "—"],
        ["Avg. comments", "—"],
      ];
  // The provider's photo addresses stop working a day after they were read.
  const fresh = (load: { state: string; savedAt?: number }) =>
    load.state === "ready" && Date.now() - (load.savedAt ?? 0) < PICTURE_AGE;
  const photo = !isLive
    ? null
    : (fresh(club) && basic?.picture) || (fresh(enrichment) && full?.picture) || null;
  const flags: [string, boolean | null | undefined][] = [
    ["Private account", basic?.private ?? full?.flags.private],
    ["Business account", basic?.business ?? full?.flags.business],
    ["Video creator", basic?.videoCreator ?? full?.flags.videoCreator],
    ["Streamer", full?.flags.streamer],
  ];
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
        { platform: ref!.platform as string, handle, url: accountUrl[ref!.platform](handle) },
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
          {!isLive && creator ? (
            <CreatorPortrait creator={creator} />
          ) : photo && photo !== brokenPhoto ? (
            <img src={photo} alt={name} referrerPolicy="no-referrer" onError={() => setBrokenPhoto(photo)} />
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
                href={ref ? accountUrl[ref.platform](handle) : (creator!.profileUrl ?? undefined)}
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
              {figures && figures.sampled > 0 && (
                <span>
                  Averages from the last {figures.sampled} posts
                  {figures.pinned > 0 && ", pinned left out"}
                </span>
              )}
            </header>
            {!ref ? (
              <p className="profile-muted">
                Post insights are not available for demo profiles.
              </p>
            ) : clubPosts.state === "loading" || clubPosts.state === "idle" ? (
              <div className="profile-posts">
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} className="profile-post skeleton-block" />
                ))}
              </div>
            ) : clubPosts.state === "error" ? (
              <p className="profile-muted">{clubPosts.error}</p>
            ) : posts.length ? (
              <>
                <div className="profile-posts" id="recent-posts">
                  {(allPosts ? posts : posts.slice(0, FIRST_POSTS)).map((item, index) => (
                    <PostCard
                      key={(item.id ?? item.url ?? "") + index}
                      item={postView(item)}
                      top={!!item.url && item.url === figures?.topUrl && !item.pinned}
                    />
                  ))}
                </div>
                {posts.length > FIRST_POSTS && (
                  <div className="profile-posts-more">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={allPosts ? "ChevronUp" : "ChevronDown"}
                      aria-controls="recent-posts"
                      aria-expanded={allPosts}
                      onClick={() => setAllPosts((open) => !open)}
                    >
                      {allPosts ? "Show fewer posts" : `See ${posts.length - FIRST_POSTS} more posts`}
                    </Button>
                  </div>
                )}
              </>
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
                latestPost={figures?.latest != null ? new Date(figures.latest).toISOString() : null}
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
                  {figures && posts.length > 1 ? `From the last ${posts.length} posts` : "From recent posts"}
                </span>
              </header>
              {clubPosts.state === "loading" || clubPosts.state === "idle" ? (
                <div className="profile-signals-loading" aria-label="Loading content signals">
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className="skeleton-block" />
                  ))}
                </div>
              ) : clubPosts.state === "error" ? (
                <p className="profile-muted">{clubPosts.error}</p>
              ) : figures?.tagged.length || figures?.hashtags.length ? (
                <div className="profile-signal-groups">
                  <Signals
                    title="Accounts tagged"
                    prefix="@"
                    items={(figures?.tagged ?? []).map((m) => ({
                      label: m.handle,
                      count: m.count,
                      href: accountUrl[ref.platform](m.handle),
                    }))}
                  />
                  <Signals
                    title="Top hashtags"
                    prefix="#"
                    items={(figures?.hashtags ?? []).map((h) => ({ label: h.label, count: h.count }))}
                  />
                </div>
              ) : (
                <p className="profile-muted">No hashtags or tagged accounts were found in the recent posts.</p>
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
              {!isLive && location && <Fact label="Location">{location}</Fact>}
              {basic?.category && <Fact label="Category">{basic.category}</Fact>}
              {full?.accountType && <Fact label="Account type">{sentenceCase(full.accountType)}</Fact>}
              {niche && (
                <Fact label="Niche">{[niche.label, niche.sub[0]?.label].filter(Boolean).join(" · ")}</Fact>
              )}
              {(basic?.following ?? full?.following) != null && (
                <Fact label="Following">{compact((basic?.following ?? full?.following)!)}</Fact>
              )}
              {isLive
                ? verified != null && <Fact label="Platform verified">{verified ? "Yes" : "No"}</Fact>
                : creator && verifiedLabel(creator) !== "—" && (
                    <Fact label="Platform verified">{verifiedLabel(creator)}</Fact>
                  )}
              {flags
                .filter(([, value]) => value != null)
                .map(([label, value]) => (
                  <Fact key={label} label={label}>
                    {value ? "Yes" : "No"}
                  </Fact>
                ))}
              {basic?.videos != null && <Fact label="Videos">{compact(basic.videos)}</Fact>}
              {basic?.totalLikes != null && <Fact label="Total likes">{compact(basic.totalLikes)}</Fact>}
              {basic?.totalViews != null && <Fact label="Total views">{compact(basic.totalViews)}</Fact>}
              {formatDate(basic?.joined) && <Fact label="Channel started">{formatDate(basic?.joined)}</Fact>}
              {figures?.latest != null && <Fact label="Latest post">{formatDate(figures.latest)}</Fact>}
              {figures?.rhythm && <Fact label="Posting pace">{figures.rhythm}</Fact>}
              {medianViews != null && <Fact label="Median views">{compact(medianViews)}</Fact>}
              {(figures?.medianLikes ?? full?.medianLikes) != null && (
                <Fact label="Median likes">{compact((figures?.medianLikes ?? full?.medianLikes)!)}</Fact>
              )}
              {(figures?.medianComments ?? full?.medianComments) != null && (
                <Fact label="Median comments">
                  {compact((figures?.medianComments ?? full?.medianComments)!)}
                </Fact>
              )}
              {creator?.source !== "lookup" && creator && (
                <Fact label="Estimated fee">€{creator.fee.toLocaleString()}</Fact>
              )}
            </dl>
            {!full && !!basic?.links.length && (
              <div className="profile-linked">
                <h3>Links in bio</h3>
                <ul className="profile-links">
                  {basic.links.map((url) => {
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
            )}
            <p className="profile-muted profile-source">
              {!isLive
                ? "An illustrative creator profile for this demo."
                : club.state === "error"
                  ? club.error
                  : "From influencers.club: the public profile and recent posts, kept here for 3 days."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
