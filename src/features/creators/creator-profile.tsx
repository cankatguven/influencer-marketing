"use client";

import { Badge, Button, Empty, Icon } from "@/components/ui";
import { compact, type Creator } from "@/lib/model";
import { useStore } from "@/lib/store";
import { findDiscoveredCreator } from "@/infrastructure/creator-discovery-cache";
import {
  saveContact,
  savedContact,
  savedPosts,
  savePosts,
} from "@/infrastructure/creator-profile-cache";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { creatorDirectory, fromLookup } from "./creator-directory";
import type {
  LookupContactResult,
  LookupPlatform,
  LookupPost,
  LookupPostsResult,
} from "./creator-lookup-types";
import {
  CreatorPortrait,
  engagementLabel,
  verifiedLabel,
} from "./creator-results";

type Load<T> =
  | { state: "idle" | "loading" }
  | { state: "ready"; data: T; savedAt?: number }
  | { state: "error"; error: string; code?: string };

/** Live Creator Lookup ids are "platform:handle"; demo creators have plain ids. */
function lookupRef(id: string) {
  const [platform, handle] = id.split(":");
  return ["instagram", "tiktok", "youtube"].includes(platform) && handle
    ? { platform: platform as LookupPlatform, handle }
    : null;
}

/** One posts request per creator at a time, however many times the effect runs. */
const postsInFlight = new Map<string, Promise<LookupPostsResult>>();
function loadPosts(id: string, ref: { platform: LookupPlatform; handle: string }) {
  let request = postsInFlight.get(id);
  if (!request) {
    request = post<LookupPostsResult>("/api/creator-lookup/posts", ref)
      .then((data) => {
        savePosts(id, data);
        return data;
      })
      .finally(() => postsInFlight.delete(id));
    postsInFlight.set(id, request);
  }
  return request;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw {
      error: (data as { error?: string }).error || "Something went wrong.",
      code: (data as { code?: string }).code,
    };
  return data as T;
}

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function PostCard({ item }: { item: LookupPost }) {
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

export function CreatorProfilePage({ id }: { id: string }) {
  const { tenant, ready, updateTenant, has, toast } = useStore();
  const router = useRouter();
  const ref = lookupRef(id);
  const [discovered, setDiscovered] = useState<Creator | null>(null);
  const [posts, setPosts] = useState<Load<LookupPostsResult>>({ state: "idle" });
  const [contact, setContact] = useState<Load<LookupContactResult>>({ state: "idle" });
  const [confirming, setConfirming] = useState(false);

  const known = creatorDirectory(tenant).find((c) => c.id === id) ?? null;
  const creator = known ?? discovered;
  const isLive = !!ref && (creator?.source === "lookup" || !creator);

  // Browser-only sources: saved discovery results and previously loaded profile data.
  useEffect(() => {
    const found = findDiscoveredCreator(id);
    if (found) setDiscovered(fromLookup(found));
    const cachedContact = savedContact(id);
    if (cachedContact) setContact({ state: "ready", data: cachedContact, savedAt: cachedContact.savedAt });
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
      .then((data) => {
        if (!live) return;
        setPosts({ state: "ready", data, savedAt: Date.now() });
      })
      .catch((cause: { error: string; code?: string }) => {
        if (live) setPosts({ state: "error", error: cause.error, code: cause.code });
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function unlockContact() {
    if (!ref) return;
    setConfirming(false);
    setContact({ state: "loading" });
    post<LookupContactResult>("/api/creator-lookup/contact", ref)
      .then((data) => {
        saveContact(id, data);
        setContact({ state: "ready", data, savedAt: Date.now() });
        toast(
          data.charged
            ? "Contact details unlocked. 1 credit used."
            : "Contact details unlocked. No credit was needed.",
        );
      })
      .catch((cause: { error: string; code?: string }) =>
        setContact({ state: "error", error: cause.error, code: cause.code }),
      );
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

  const name = creator?.name ?? "@" + ref!.handle;
  const handle = creator?.handle ?? ref!.handle;
  const platform =
    creator?.platform ??
    { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" }[ref!.platform];
  const location = creator ? [creator.city, creator.country].filter(Boolean).join(", ") : "";
  const shortlisted = tenant.shortlist.includes(id);
  const metrics = posts.state === "ready" ? posts.data.metrics : null;
  const contactData = contact.state === "ready" ? contact.data : null;
  const stats: [string, string][] = [
    ["Followers", creator ? compact(creator.followers) : "—"],
    ["Engagement", creator ? engagementLabel(creator) : "—"],
    ["Avg. views", metrics?.avgViews != null ? compact(metrics.avgViews) : "—"],
    ["Avg. likes", metrics?.avgLikes != null ? compact(metrics.avgLikes) : "—"],
    ["Avg. comments", metrics?.avgComments != null ? compact(metrics.avgComments) : "—"],
  ];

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
            <Badge tone={isLive ? "green" : "neutral"}>
              {isLive ? "Creator Lookup profile" : "Demo profile"}
            </Badge>
            {creator?.lookupVerified && (
              <Badge tone="neutral">
                <Icon name="CheckCircle2" size={13} /> Verified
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
          <p className="profile-hero-bio">{creator?.bio || "No bio provided."}</p>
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
        <section className="profile-panel">
          <header>
            <h2>Recent posts</h2>
            {metrics && <span>Averages from the last {metrics.sampled} posts</span>}
          </header>
          {!ref ? (
            <p className="profile-muted">
              Post insights are available for live Creator Lookup profiles.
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
                <PostCard key={(item.url ?? "") + index} item={item} />
              ))}
            </div>
          ) : (
            <p className="profile-muted">No recent posts are available for this creator.</p>
          )}
        </section>

        <aside className="profile-side">
          <section className="profile-panel">
            <header>
              <h2>Contact</h2>
            </header>
            {!ref ? (
              <p className="profile-muted">
                Demo creators are contacted through campaign invitations.
              </p>
            ) : contactData ? (
              <dl className="profile-facts">
                <div>
                  <dt>Email</dt>
                  <dd>
                    {contactData.email ? (
                      <a href={`mailto:${contactData.email}`}>{contactData.email}</a>
                    ) : (
                      "Not available"
                    )}
                  </dd>
                </div>
                {contactData.fullName && (
                  <div>
                    <dt>Full name</dt>
                    <dd>{contactData.fullName}</dd>
                  </div>
                )}
                {contactData.country && (
                  <div>
                    <dt>Country</dt>
                    <dd>{contactData.country}</dd>
                  </div>
                )}
                {contactData.totalAudience != null && (
                  <div>
                    <dt>Audience, all platforms</dt>
                    <dd>{compact(contactData.totalAudience)}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <>
                <p className="profile-muted">
                  Unlock the creator’s email and details. Uses 1 Creator Lookup credit,
                  or none if this creator is already in your account. Unlocked details stay
                  saved here.
                </p>
                {contact.state === "error" && (
                  <p className="profile-error" role="alert">
                    {contact.error}
                  </p>
                )}
                {confirming ? (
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
                    disabled={
                      contact.state === "loading" ||
                      (contact.state === "error" && contact.code === "no_email")
                    }
                    onClick={() => setConfirming(true)}
                  >
                    {contact.state === "loading" ? "Unlocking…" : "Unlock contact details"}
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
              <div>
                <dt>Platform</dt>
                <dd>{platform}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{location || contactData?.country || "Not provided"}</dd>
              </div>
              <div>
                <dt>Platform verified</dt>
                <dd>{creator ? verifiedLabel(creator) : "—"}</dd>
              </div>
              {metrics?.medianViews != null && (
                <div>
                  <dt>Median views</dt>
                  <dd>{compact(metrics.medianViews)}</dd>
                </div>
              )}
              {metrics?.medianLikes != null && (
                <div>
                  <dt>Median likes</dt>
                  <dd>{compact(metrics.medianLikes)}</dd>
                </div>
              )}
              {creator?.source !== "lookup" && creator && (
                <div>
                  <dt>Estimated fee</dt>
                  <dd>€{creator.fee.toLocaleString()}</dd>
                </div>
              )}
            </dl>
            <p className="profile-muted profile-source">
              {isLive
                ? "Public profile data from Creator Lookup. Collaboration fees are agreed with the creator."
                : "An illustrative creator profile for this demo."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
