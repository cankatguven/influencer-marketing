"use client";
import { updateQuery, useQueryState } from "@/hooks/use-navigation-state";
import { useSessionState } from "@/hooks/use-session-state";
import { readDraft, writeDraft } from "@/infrastructure/session-drafts";

import {
  Input,
  TabBar,
  Avatar,
  Badge,
  Button,
  Empty,
  Field,
  Icon,
  Modal,
  PageHead,
} from "@/components/ui";
import { Select } from "@/components/ui/select";
import { compact, type Creator } from "@/lib/model";
import { creatorDirectory } from "./creator-directory";
import type {
  LookupPlatform,
  LookupSearchFilters,
} from "./creator-lookup-types";
import {
  DiscoveryFilterPanel,
  defaultAdvanced,
  type AdvancedFilters,
  similarSearchKey,
} from "./discovery-filter-panel";
import {
  describeFilters,
  filtersKey,
  followerRanges,
  parseRange,
  viewMinimums,
} from "./discovery-filters";
import {
  CreatorPortrait,
  CreatorResults,
  CreatorSkeletons,
  creatorPhoto,
  engagementLabel,
  verifiedLabel,
} from "./creator-results";
import { useCreatorDiscovery } from "./use-creator-discovery";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

export function Creators() {
  const { tenant } = useStore();
  return <CreatorDiscovery key={tenant.id} />;
}

function CreatorDiscovery() {
  const {
    tenant,
    campaigns,
    ready,
    updateTenant,
    updateCampaign,
    has,
    log,
    toast,
  } = useStore();
  const router = useRouter();
  const [tab, setTab] = useQueryState("tab", "Discover", {
    values: ["Discover", "Your shortlist"],
  });
  const [querySearch] = useQueryState("search", "");
  const [queryPlatform] = useQueryState("platform", "instagram", {
    values: ["instagram", "tiktok", "youtube"],
  });
  const [search, setSearch] = useState(querySearch);
  const [platform, setPlatform] = useState(queryPlatform);
  useEffect(() => {
    setSearch(querySearch);
    setPlatform(queryPlatform);
  }, [querySearch, queryPlatform]);
  const [main, setMain] = useSessionState<{
    scope: "bio" | "captions";
    followers: string;
    views: string;
  }>(`discovery:${tenant.id}:main-filters`, {
    scope: "bio",
    followers: "",
    views: "",
  });
  const [advanced, setAdvanced] = useSessionState<AdvancedFilters>(
    `discovery:${tenant.id}:advanced-filters`,
    defaultAdvanced,
  );
  const [sort, setSort] = useQueryState("sort", "followers", {
    values: ["followers", "engagement"],
  });
  const [view, setView] = useQueryState("view", "grid");
  const [profileId, setProfileId] = useQueryState("profile", "");
  const discovery = useCreatorDiscovery(tenant.id, ready && tab === "Discover");
  const live = [...discovery.items, ...discovery.extraDemo];
  const saved = tenant.lookupCreators ?? [];
  const directory = creatorDirectory(tenant);
  const creators =
    tab === "Discover"
      ? live
      : directory.filter((creator) => tenant.shortlist.includes(creator.id));
  const profile =
    [...live, ...directory].find((creator) => creator.id === profileId) || null;
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      tab !== "Discover" ||
      discovery.loading ||
      !discovery.hasMore ||
      !sentinel.current
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) discovery.loadMore();
      },
      { rootMargin: "160px" },
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [tab, discovery.loading, discovery.hasMore, discovery.loadMore]);
  const setProfile = (creator: Creator | null) =>
    setProfileId(creator?.id || "");
  const [selected, setSelected] = useSessionState<string[]>(
    `discovery:${tenant.id}:selected`,
    [],
  );
  const [compare, setCompare] = useState(false);
  const [campaignModal, setCampaignModal] = useState(false);
  const [target, setTarget] = useState("");
  const chosen = [...live, ...directory].filter(
    (creator, index, all) =>
      selected.includes(creator.id) &&
      all.findIndex((item) => item.id === creator.id) === index,
  );
  function remember(items: Creator[]) {
    updateTenant(
      {
        lookupCreators: [
          ...saved,
          ...items.filter(
            (item) =>
              item.source === "lookup" && !saved.some((v) => v.id === item.id),
          ),
        ],
      },
      "campaigns",
    );
  }
  function shortlist(id: string) {
    const creator = [...live, ...directory].find((item) => item.id === id);
    updateTenant(
      {
        lookupCreators:
          creator?.source === "lookup" && !saved.some((item) => item.id === id)
            ? [...saved, creator]
            : saved,
        shortlist: tenant.shortlist.includes(id)
          ? tenant.shortlist.filter((v) => v !== id)
          : [...tenant.shortlist, id],
      },
      "campaigns",
    );
  }
  function select(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );
  }
  const results = creators
    .slice()
    .sort((a, b) =>
      sort === "engagement"
        ? (b.source === "lookup" ? (b.lookupEngagement ?? -1) : b.engagement) -
          (a.source === "lookup" ? (a.lookupEngagement ?? -1) : a.engagement)
        : b.followers - a.followers,
    );
  const followerRange = parseRange(main.followers);
  const draft: LookupSearchFilters = {
    ...advanced,
    platform: platform as LookupPlatform,
    market: advanced.market ?? "",
    keyword: search.trim(),
    keywordScope: main.scope,
    minFollowers: followerRange.min,
    maxFollowers: followerRange.max,
    minViews: main.views ? Number(main.views) : undefined,
  };
  // Searches are explicit: each live request spends daily quota, so filters
  // apply on "Search creators" and the toolbar shows when they have changed.
  const [submittedKey, setSubmittedKey] = useState<string | null>(null);
  const appliedKey =
    submittedKey ??
    filtersKey(
      discovery.filters ?? {
        ...defaultAdvanced,
        platform: "instagram",
        market: "",
        keyword: "",
      },
    );
  const pending = tab === "Discover" && filtersKey(draft) !== appliedKey;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateQuery({
      tab: "Discover",
      search: search.trim() || null,
      platform,
      country: null,
    });
    setSelected([]);
    setSubmittedKey(filtersKey(draft));
    discovery.search(draft);
  }
  // "Find similar creators" on a full profile asks for exactly one search on arrival.
  useEffect(() => {
    if (!ready) return;
    const key = similarSearchKey(tenant.id);
    const run = readDraft<{ platform: string; handle: string } | null>(key, null);
    if (!run || run.platform !== platform || run.handle !== advanced.similarTo) return;
    writeDraft(key, null);
    setTab("Discover");
    setSelected([]);
    setSubmittedKey(filtersKey(draft));
    discovery.search(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tenant.id, platform, advanced.similarTo]);
  const resultProps = {
    view,
    selected,
    shortlist: tenant.shortlist,
    canEdit: has("campaigns"),
    onSelect: select,
    onShortlist: shortlist,
    onProfile: setProfile,
  };
  const noticePanel = discovery.notice && (
    <div className="discovery-notice" role="status">
      <Icon name="Info" size={18} />
      <div>
        <strong>
          {discovery.notice.code === "usage_pricing_required" ||
          discovery.notice.code === "insufficient_credits"
            ? "Live discovery is paused"
            : "Live profiles could not be loaded"}
        </strong>
        <p>{discovery.notice.error}</p>
        {discovery.notice.retryAt && (
          <p>
            Live requests can resume after{" "}
            {new Date(discovery.notice.retryAt).toLocaleString("en-GB", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            (your local time).
          </p>
        )}
      </div>
      <Button
        variant="secondary"
        disabled={!!discovery.loading}
        onClick={discovery.retry}
      >
        Try live again
      </Button>
    </div>
  );
  return (
    <>
      <PageHead
        eyebrow="YOUR NEXT GREAT COLLABORATION"
        title="Find your kind of people."
        description="Discover creators and build a shortlist for your next collaboration."
        actions={
          <Badge tone="neutral">
            <Icon name="UsersRound" size={14} />
            {discovery.source === "demo"
              ? "Demo discovery"
              : discovery.source === "saved"
                ? "Saved discovery"
                : "Live discovery"}
          </Badge>
        }
      />
      <TabBar>
        <button
          className={tab === "Discover" ? "active" : ""}
          onClick={() => setTab("Discover")}
        >
          Discover creators
          {discovery.isSearch && (
            <span>{discovery.total.toLocaleString()}</span>
          )}
        </button>
        <button
          className={tab === "Your shortlist" ? "active" : ""}
          onClick={() => setTab("Your shortlist")}
        >
          Your shortlist
          <span>
            {
              directory.filter((creator) =>
                tenant.shortlist.includes(creator.id),
              ).length
            }
          </span>
        </button>
      </TabBar>
      <form className="toolbar creator-toolbar" onSubmit={submit}>
        <div className="search-box">
          <Icon name="Search" size={16} />
          <Input
            aria-label="Search creators"
            placeholder={
              main.scope === "captions"
                ? "Words in recent captions, e.g. morning routine"
                : "Bio keyword or niche, e.g. skincare"
            }
            title="Separate several keywords with commas."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="keyword-scope" role="group" aria-label="Search in">
            {(["bio", "captions"] as const).map((scope) => (
              <button
                key={scope}
                type="button"
                aria-pressed={main.scope === scope}
                onClick={() => setMain({ ...main, scope })}
              >
                {scope === "bio" ? "Bio" : "Captions"}
              </button>
            ))}
          </div>
        </div>
        <Select
          aria-label="Platform filter"
          className="toolbar-platform"
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
        >
          <option value="instagram">Instagram</option>
          <option value="tiktok">TikTok</option>
          <option value="youtube">YouTube</option>
        </Select>
        <Select
          aria-label="Followers filter"
          className="toolbar-followers"
          value={main.followers}
          onChange={(e) => setMain({ ...main, followers: e.target.value })}
          options={followerRanges}
          clearable
        />
        <Select
          aria-label="Average views filter"
          className="toolbar-views"
          value={main.views}
          onChange={(e) => setMain({ ...main, views: e.target.value })}
          options={viewMinimums}
          clearable
        />
        <DiscoveryFilterPanel
          platform={platform as LookupPlatform}
          value={advanced}
          onChange={setAdvanced}
        />
        <Button
          type="submit"
          icon="Search"
          className={pending ? "toolbar-submit is-pending" : "toolbar-submit"}
          disabled={!!discovery.loading}
          aria-describedby={pending ? "discovery-pending" : undefined}
        >
          {discovery.loading === "initial" ? "Searching…" : "Search creators"}
        </Button>
        <div className="view-switch">
          <button
            type="button"
            aria-label="Grid view"
            className={view === "grid" ? "active" : ""}
            onClick={() => setView("grid")}
          >
            <Icon name="LayoutDashboard" size={16} />
          </button>
          <button
            type="button"
            aria-label="List view"
            className={view === "list" ? "active" : ""}
            onClick={() => setView("list")}
          >
            <Icon name="Menu" size={16} />
          </button>
        </div>
      </form>
      {tab === "Discover" && (
        <div className="discovery-source">
          <span>
            {pending && !discovery.loading && (
              <>
                <span id="discovery-pending" className="discovery-pending">
                  Filters changed. Search to update results.
                </span>{" "}
              </>
            )}
            {discovery.source === "demo"
              ? "Illustrative profiles for exploring the demo."
              : discovery.savedAt
                ? "Saved in this browser · " +
                  new Date(discovery.savedAt).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Finding people for your next collaboration."}
            {discovery.filters &&
              describeFilters(discovery.filters).map((part) => " · " + part)}
          </span>
          {discovery.source !== "demo" && (
            <button
              className="text-link"
              onClick={discovery.refresh}
              disabled={!!discovery.loading}
              title="Request fresh profiles from Creator Lookup; may use your daily allowance."
            >
              Refresh live results
              <Icon name="RotateCcw" size={13} />
            </button>
          )}
        </div>
      )}
      {tab === "Discover" &&
        discovery.notice?.position === "top" &&
        noticePanel}
      <div className="results-heading">
        <p>
          <strong>
            {tab === "Your shortlist"
              ? results.length + " shortlisted creators"
              : discovery.loading === "initial"
                ? "Finding creators…"
                : discovery.isSearch
                  ? discovery.total.toLocaleString() +
                    (discovery.source === "demo"
                      ? " demo matches"
                      : " matching creators")
                  : discovery.source === "saved"
                    ? "Recently discovered"
                    : discovery.source === "demo"
                      ? "Explore demo creators"
                      : "Explore creators"}
          </strong>
          {tab === "Discover" && discovery.isSearch && !discovery.loading && (
            <span>
              {" "}
              ·{" "}
              {
                results.filter(
                  (c) => discovery.source === "demo" || c.source === "lookup",
                ).length
              }{" "}
              shown
              {discovery.extraDemo.length
                ? ` · ${discovery.extraDemo.length} demo profiles`
                : ""}
            </span>
          )}
        </p>
        <label>
          Sort shown
          <Select
            aria-label="Sort creators"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="followers">Most followers</option>
            <option value="engagement">Highest engagement</option>
          </Select>
        </label>
      </div>
      {tab === "Discover" && discovery.loading === "initial" ? (
        <CreatorSkeletons view={view} />
      ) : !results.length ? (
        <Empty
          title={
            tab === "Your shortlist"
              ? "Your shortlist is empty."
              : "No creators found."
          }
          description={
            tab === "Your shortlist"
              ? "Save creators from Discover to compare and add them to campaigns."
              : "Try a broader keyword or fewer filters."
          }
        />
      ) : (
        <CreatorResults items={results} {...resultProps} />
      )}
      {tab === "Discover" && (
        <>
          {discovery.loading === "more" && (
            <div className="discovery-loading-more">
              <CreatorSkeletons view={view} count={12} />
            </div>
          )}
          {discovery.notice?.position === "bottom" && noticePanel}
          <div
            ref={sentinel}
            className="discovery-sentinel"
            aria-hidden="true"
          />
          {!discovery.hasMore && !discovery.loading && !!results.length && (
            <p className="discovery-end">
              You’re all caught up. Try another search to explore more.
            </p>
          )}
        </>
      )}
      {chosen.length > 0 && (
        <div className="selection-bar">
          <span>
            <strong>{chosen.length}</strong> creators selected
          </span>
          <Button
            variant="secondary"
            onClick={() => setCompare(true)}
            disabled={chosen.length < 2 || chosen.length > 3}
          >
            Compare {chosen.length > 3 ? "(max 3)" : ""}
          </Button>
          <Button
            variant="secondary"
            disabled={!has("campaigns")}
            icon="Bookmark"
            onClick={() => {
              updateTenant(
                {
                  lookupCreators: [
                    ...saved,
                    ...chosen.filter(
                      (creator) =>
                        creator.source === "lookup" &&
                        !saved.some((item) => item.id === creator.id),
                    ),
                  ],
                  shortlist: [
                    ...new Set([
                      ...tenant.shortlist,
                      ...chosen.map((creator) => creator.id),
                    ]),
                  ],
                },
                "campaigns",
              );
              toast("Creators added to your shortlist.");
              setSelected([]);
            }}
          >
            Save to shortlist
          </Button>
          <Button
            disabled={!has("campaigns")}
            onClick={() => setCampaignModal(true)}
          >
            Add to campaign
            <Icon name="ArrowRight" size={16} />
          </Button>
          <button
            className="icon-btn"
            aria-label="Clear selection"
            onClick={() => setSelected([])}
          >
            <Icon name="X" />
          </button>
        </div>
      )}
      <Modal
        open={!!profile}
        onClose={() => setProfile(null)}
        title={profile?.name || "Creator profile"}
        description={profile ? "@" + profile.handle : undefined}
        drawer
      >
        {profile && (
          <>
            <div className="lookup-profile-photo">
              <CreatorPortrait creator={profile} />
            </div>
            <div className="profile-heading">
              <div>
                <Badge tone={profile.source === "lookup" ? "green" : "neutral"}>
                  {profile.source === "lookup"
                    ? "Creator Lookup profile"
                    : "Demo profile"}
                </Badge>
                <p>
                  <Icon name="MapPin" size={13} />
                  {[profile.city, profile.country].filter(Boolean).join(", ") ||
                    "Location not provided"}{" "}
                  · {profile.platform}
                </p>
              </div>
              <Button
                variant="secondary"
                icon={
                  tenant.shortlist.includes(profile.id) ? "Check" : "Bookmark"
                }
                disabled={!has("campaigns")}
                onClick={() => shortlist(profile.id)}
              >
                {tenant.shortlist.includes(profile.id)
                  ? "Shortlisted"
                  : "Shortlist"}
              </Button>
            </div>
            <p className="profile-bio">{profile.bio || "No bio provided."}</p>
            <div className="profile-stats">
              <div>
                <strong>{compact(profile.followers)}</strong>
                <span>Followers</span>
              </div>
              <div>
                <strong>{engagementLabel(profile)}</strong>
                <span>Engagement</span>
              </div>
              <div>
                <strong>{verifiedLabel(profile)}</strong>
                <span>Platform verified</span>
              </div>
            </div>
            <p className="source-note">
              {profile.source === "lookup"
                ? "Public profile information from Creator Lookup. Collaboration fees are agreed with the creator."
                : "An illustrative creator profile for this demo."}
            </p>
            <Button
              variant="secondary"
              className="full-width profile-full-link"
              icon="ExternalLink"
              onClick={() => {
                setProfile(null);
                router.push("/creators/" + encodeURIComponent(profile.id));
              }}
            >
              View full profile
            </Button>
            {profile.profileUrl && (
              <a
                className="text-link"
                href={profile.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                View public profile <Icon name="ArrowUpRight" size={14} />
              </a>
            )}
            <Button
              className="full-width"
              disabled={!has("campaigns")}
              onClick={() => {
                remember([profile]);
                setSelected([profile.id]);
                setProfile(null);
                setCampaignModal(true);
              }}
            >
              Add to a campaign
              <Icon name="ArrowRight" size={16} />
            </Button>
          </>
        )}
      </Modal>
      <Modal
        open={compare}
        onClose={() => setCompare(false)}
        title="A thoughtful side-by-side"
        description="Compare the signals that matter for your brand."
        wide
      >
        <div
          className="compare-grid"
          style={{
            gridTemplateColumns: `repeat(${Math.min(chosen.length, 3)},1fr)`,
          }}
        >
          {chosen.slice(0, 3).map((c) => (
            <div key={c.id}>
              <Avatar name={c.name} photo={creatorPhoto(c)} size={70} />
              <h3>{c.name}</h3>
              <p className="muted">
                {c.platform} · {c.country || "Location unavailable"}
              </p>
              {[
                ["Followers", compact(c.followers)],
                ["Engagement", engagementLabel(c)],
                ["Platform verified", verifiedLabel(c)],
                [
                  "Estimated fee",
                  c.source === "lookup"
                    ? "On request"
                    : "€" + c.fee.toLocaleString(),
                ],
              ].map(([l, v]) => (
                <div className="compare-stat" key={l}>
                  <span>{l}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Modal>
      <Modal
        open={campaignModal}
        onClose={() => setCampaignModal(false)}
        title="Give this connection a purpose."
        description={`Add ${chosen.length} creator${chosen.length === 1 ? "" : "s"} to a campaign shortlist. Invitations are reviewed and sent from the campaign.`}
      >
        <Field label="Choose campaign">
          <Select
            aria-label="Target campaign"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">Select a campaign</option>
            {campaigns
              .filter((c) => ["Draft", "Active"].includes(c.status))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
          </Select>
        </Field>
        <div className="dialog-actions">
          <Button
            variant="secondary"
            onClick={() => {
              remember(chosen);
              setCampaignModal(false);
              router.push(
                "/campaigns/new?creators=" +
                  encodeURIComponent(
                    chosen.map((creator) => creator.id).join(","),
                  ),
              );
            }}
          >
            Create new campaign
          </Button>
          <Button
            disabled={!target || !has("campaigns")}
            onClick={() => {
              const c = campaigns.find((c) => c.id === target);
              if (c) {
                remember(chosen);
                updateCampaign(c.id, {
                  selected: [
                    ...new Set([
                      ...c.selected,
                      ...chosen.map((creator) => creator.id),
                    ]),
                  ],
                  shortlistApproved: false,
                });
                log(
                  "Matching & lead generation",
                  "Creators shortlisted",
                  `${chosen.length} creators added`,
                  c.id,
                );
                setCampaignModal(false);
                setSelected([]);
                toast("Creators added. Review the shortlist in your campaign.");
                router.push("/campaigns/" + c.id);
              }
            }}
          >
            Add creators
          </Button>
        </div>
      </Modal>
    </>
  );
}
