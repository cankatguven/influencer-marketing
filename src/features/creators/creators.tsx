"use client";
import { useQueryState } from "@/hooks/use-navigation-state";
import { useSessionState } from "@/hooks/use-session-state";

import {
Card,
Checkbox,
Input,
TabBar,
Table,
TableBody,
TableCell,
TableHead,
TableHeader,
TableRow,
} from "@/components/ui";

import {
AIButton,
AIResult,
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
import { compact,creators,money,type Creator } from "@/lib/model";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function Creators() {
  const {
    tenant,
    campaigns,
    updateTenant,
    updateCampaign,
    runAI,
    busy,
    has,
    log,
    toast,
  } = useStore();
  const router = useRouter();
  const [tab, setTab] = useQueryState("tab", "Discover", { values: ["Discover", "Your shortlist"] });
  const [search, setSearch] = useQueryState("search", "", { mode: "replace" });
  const [platform, setPlatform] = useQueryState("platform", "All platforms");
  const [country, setCountry] = useQueryState("country", "All markets");
  const [category, setCategory] = useQueryState("category", "All categories");
  const [filters, setFilters] = useState(false);
  const [minEng, setMinEng] = useSessionState(`discovery:${tenant.id}:minEng`, 0);
  const [minQuality, setMinQuality] = useSessionState(`discovery:${tenant.id}:minQuality`, 0);
  const [sort, setSort] = useQueryState("sort", "fit");
  const [view, setView] = useQueryState("view", "grid");
  const [profileId, setProfileId] = useQueryState("profile", "");
  const profile = creators.find((creator) => creator.id === profileId) || null;
  const setProfile = (creator: Creator | null) => setProfileId(creator?.id || "");
  const [selected, setSelected] = useSessionState<string[]>(`discovery:${tenant.id}:selected`, []);
  const [compare, setCompare] = useState(false);
  const [campaignModal, setCampaignModal] = useState(false);
  const [target, setTarget] = useState("");
  const [aiPrompt, setAiPrompt] = useSessionState(`discovery:${tenant.id}:aiPrompt`, "");
  const [aiDone, setAiDone] = useSessionState(`discovery:${tenant.id}:aiDone`, false);
  function shortlist(id: string) {
    updateTenant(
      {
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
    .filter(
      (c) =>
        (tab === "Discover" || tenant.shortlist.includes(c.id)) &&
        `${c.name} ${c.handle} ${c.category}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (platform === "All platforms" || c.platform === platform) &&
        (country === "All markets" || c.country === country) &&
        (category === "All categories" || c.category === category) &&
        c.engagement >= minEng &&
        c.quality >= minQuality,
    )
    .sort((a, b) =>
      sort === "followers"
        ? b.followers - a.followers
        : sort === "engagement"
          ? b.engagement - a.engagement
          : sort === "fee"
            ? a.fee - b.fee
            : b.match - a.match,
    );
  function aiSearch() {
    runAI("matching", () => {
      const q = aiPrompt.toLowerCase();
      setCountry(
        q.includes("german") || q.includes("berlin")
          ? "Germany"
          : q.includes("france") || q.includes("french")
            ? "France"
            : q.includes("uk") ||
                q.includes("british") ||
                q.includes("london") ||
                q.includes("english")
              ? "United Kingdom"
              : "All markets",
      );
      setPlatform(
        q.includes("tiktok")
          ? "TikTok"
          : q.includes("youtube")
            ? "YouTube"
            : q.includes("instagram")
              ? "Instagram"
              : "All platforms",
      );
      setCategory(
        q.includes("skincare")
          ? "Skincare"
          : q.includes("beauty")
            ? "Beauty"
            : q.includes("lifestyle")
              ? "Lifestyle"
              : q.includes("wellness")
                ? "Wellness"
                : q.includes("style")
                  ? "Style"
                  : "All categories",
      );
      setMinQuality(q.includes("90") ? 90 : 0);
      setMinEng(q.includes("5%") ? 5 : 0);
      setSearch("");
      setAiDone(true);
      log("Matching & lead generation", "Search interpreted", aiPrompt);
    });
  }
  return (
    <>
      <PageHead
        eyebrow="YOUR NEXT GREAT COLLABORATION"
        title="Find your kind of people."
        description="Thoughtful matches. Authentic voices. A connection that makes sense."
        actions={
          <Badge tone="neutral">
            <Icon name="UsersRound" size={14} />8 curated demo creators
          </Badge>
        }
      />
      <div className="discovery-prompt">
        <div className="discovery-ai-mark">
          <Icon name="Sparkles" size={23} />
        </div>
        <div className="discovery-input">
          <label htmlFor="creator-ai">
            Describe the creators you have in mind.
          </label>
          <Input
            id="creator-ai"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && aiPrompt.trim()) aiSearch();
            }}
            placeholder="e.g. UK skincare creators on Instagram, 90% real followers…"
          />
        </div>
        <AIButton
          busy={busy === "matching"}
          onClick={aiSearch}
          disabled={!aiPrompt.trim()}
        >
          Find my people
        </AIButton>
      </div>
      {aiDone && (
        <div className="extracted-filters">
          <Icon name="Sparkles" size={15} />
          <span>AI interpreted your brief</span>
          {[
            country,
            platform,
            category,
            minQuality ? `${minQuality}%+ authentic audience` : null,
            minEng ? `${minEng}%+ engagement` : null,
          ]
            .filter((f) => f && !f.startsWith("All"))
            .map((f) => (
              <Badge tone="purple" key={f}>
                {f}
              </Badge>
            ))}
          <small>Matched against the sample creator directory</small>
          <button
            className="icon-btn"
            aria-label="Dismiss extracted filters"
            onClick={() => setAiDone(false)}
          >
            <Icon name="X" size={14} />
          </button>
        </div>
      )}
      <TabBar>
        <button
          className={tab === "Discover" ? "active" : ""}
          onClick={() => setTab("Discover")}
        >
          Discover creators<span>{creators.length}</span>
        </button>
        <button
          className={tab === "Your shortlist" ? "active" : ""}
          onClick={() => setTab("Your shortlist")}
        >
          Your shortlist<span>{tenant.shortlist.length}</span>
        </button>
      </TabBar>
      <div className="toolbar creator-toolbar">
        <div className="search-box">
          <Icon name="Search" size={16} />
          <Input
            aria-label="Search creators"
            placeholder="Search name, handle or niche…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          aria-label="Platform filter"
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
        >
          {["All platforms", "Instagram", "TikTok", "YouTube"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Select>
        <Select
          aria-label="Market filter"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        >
          {["All markets", "United Kingdom", "Germany", "France"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Select>
        <Button
          variant="secondary"
          icon="SlidersHorizontal"
          onClick={() => setFilters(!filters)}
        >
          Filters
          {(minEng > 0 || minQuality > 0 || category !== "All categories") && (
            <span className="status-dot" />
          )}
        </Button>
        <div className="view-switch">
          <button
            aria-label="Grid view"
            className={view === "grid" ? "active" : ""}
            onClick={() => setView("grid")}
          >
            <Icon name="LayoutDashboard" size={16} />
          </button>
          <button
            aria-label="List view"
            className={view === "list" ? "active" : ""}
            onClick={() => setView("list")}
          >
            <Icon name="Menu" size={16} />
          </button>
        </div>
      </div>
      {filters && (
        <div className="expanded-filters">
          <Field label="Category">
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {[
                "All categories",
                "Skincare",
                "Beauty",
                "Lifestyle",
                "Wellness",
                "Style",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label={`Minimum engagement: ${minEng}%`}>
            <Input
              aria-label="Minimum engagement"
              type="range"
              min="0"
              max="9"
              step="0.5"
              value={minEng}
              onChange={(e) => setMinEng(Number(e.target.value))}
            />
          </Field>
          <Field label={`Authentic audience: ${minQuality}%+`}>
            <Input
              aria-label="Minimum authentic audience"
              type="range"
              min="0"
              max="100"
              step="5"
              value={minQuality}
              onChange={(e) => setMinQuality(Number(e.target.value))}
            />
          </Field>
          <button
            className="text-link"
            onClick={() => {
              setSearch("");
              setCategory("All categories");
              setCountry("All markets");
              setPlatform("All platforms");
              setMinEng(0);
              setMinQuality(0);
              setAiDone(false);
            }}
          >
            Clear all filters
          </button>
        </div>
      )}
      <div className="results-heading">
        <p>
          <strong>{results.length} creators</strong> with a little something in
          common.
        </p>
        <label>
          Sort by{" "}
          <Select
            aria-label="Sort creators"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="fit">Best fit</option>
            <option value="followers">Most followers</option>
            <option value="engagement">Highest engagement</option>
            <option value="fee">Lowest fee</option>
          </Select>
        </label>
      </div>
      {results.length === 0 ? (
        <Empty
          title="A different filter might find your people."
          description="Try a broader market, category or engagement range."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setCategory("All categories");
                setCountry("All markets");
                setPlatform("All platforms");
                setMinEng(0);
                setMinQuality(0);
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : view === "grid" ? (
        <div className="creators-grid">
          {results.map((c) => (
            <article
              className={`creator-card ${selected.includes(c.id) ? "is-selected" : ""}`}
              key={c.id}
            >
              <div className="creator-photo">
                <button
                  className="creator-photo-link"
                  onClick={() => setProfile(c)}
                  aria-label={`View ${c.name}`}
                >
                  <img src={`/images/${c.image}.jpg`} alt={c.name} />
                </button>
                <label className="creator-checkbox">
                  <Checkbox
                    checked={selected.includes(c.id)}
                    onChange={() => select(c.id)}
                    aria-label={`Select ${c.name}`}
                  />
                </label>
                <button
                  className={`save-creator ${tenant.shortlist.includes(c.id) ? "saved" : ""}`}
                  onClick={() => shortlist(c.id)}
                  disabled={!has("campaigns")}
                  aria-label={`${tenant.shortlist.includes(c.id) ? "Remove" : "Add"} ${c.name} ${tenant.shortlist.includes(c.id) ? "from" : "to"} shortlist`}
                >
                  <Icon name="Bookmark" size={17} />
                </button>
                <span className="creator-fit">
                  <Icon name="Sparkles" size={12} />
                  {c.match}% fit
                </span>
                <span className="creator-niche">{c.category}</span>
              </div>
              <div className="creator-body">
                <div className="creator-name">
                  <button onClick={() => setProfile(c)}>
                    {c.name}
                    <Icon name="CheckCircle2" size={13} />
                  </button>
                  <Icon
                    name={
                      c.platform === "Instagram"
                        ? "Instagram"
                        : c.platform === "YouTube"
                          ? "Youtube"
                          : "Music2"
                    }
                    size={17}
                  />
                </div>
                <span className="creator-handle">@{c.handle}</span>
                <div className="creator-location">
                  <Icon name="MapPin" size={12} />
                  {c.city}, {c.country === "United Kingdom" ? "UK" : c.country}
                </div>
                <div className="creator-stats">
                  <div>
                    <strong>{compact(c.followers)}</strong>
                    <small>Followers</small>
                  </div>
                  <div>
                    <strong>{c.engagement}%</strong>
                    <small>Engagement</small>
                  </div>
                  <div>
                    <strong>{c.quality}%</strong>
                    <small>Real audience</small>
                  </div>
                </div>
                <div className="creator-card-bottom">
                  <span>
                    From <strong>{money(c.fee)}</strong>
                  </span>
                  <button onClick={() => setProfile(c)} className="text-link">
                    View profile
                    <Icon name="ArrowUpRight" size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Card className="table-wrap overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeader>Creator</TableHeader>
                <TableHeader>Market</TableHeader>
                <TableHeader>Followers</TableHeader>
                <TableHeader>Engagement</TableHeader>
                <TableHeader>Fit score</TableHeader>
                <TableHeader>Est. fee</TableHeader>
                <TableHeader />
              </TableRow>
            </TableHead>
            <TableBody>
              {results.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <button
                      className="creator-table-name"
                      onClick={() => setProfile(c)}
                    >
                      <Avatar id={c.id} size={38} />
                      <span>
                        <strong>{c.name}</strong>
                        <small>@{c.handle}</small>
                      </span>
                    </button>
                  </TableCell>
                  <TableCell>{c.country}</TableCell>
                  <TableCell>{compact(c.followers)}</TableCell>
                  <TableCell>{c.engagement}%</TableCell>
                  <TableCell>
                    <Badge tone="green">{c.match}% match</Badge>
                  </TableCell>
                  <TableCell>{money(c.fee)}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      disabled={!has("campaigns")}
                      icon={tenant.shortlist.includes(c.id) ? "Check" : "Plus"}
                      onClick={() => shortlist(c.id)}
                    >
                      {tenant.shortlist.includes(c.id)
                        ? "Shortlisted"
                        : "Shortlist"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      {selected.length > 0 && (
        <div className="selection-bar">
          <span>
            <strong>{selected.length}</strong> creators selected
          </span>
          <Button
            variant="secondary"
            onClick={() => setCompare(true)}
            disabled={selected.length < 2 || selected.length > 3}
          >
            Compare {selected.length > 3 ? "(max 3)" : ""}
          </Button>
          <Button
            variant="secondary"
            disabled={!has("campaigns")}
            icon="Bookmark"
            onClick={() => {
              updateTenant(
                { shortlist: [...new Set([...tenant.shortlist, ...selected])] },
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
            <img
              className="profile-banner"
              src={`/images/${profile.image}.jpg`}
              alt={profile.name}
            />
            <div className="profile-heading">
              <div>
                <Badge tone="green">
                  <Icon name="Sparkles" size={12} />
                  {profile.match}% brand fit
                </Badge>
                <p>
                  <Icon name="MapPin" size={13} />
                  {profile.city} · {profile.language} · {profile.platform}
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
            <p className="profile-bio">{profile.bio}</p>
            <div className="profile-stats">
              <div>
                <strong>{compact(profile.followers)}</strong>
                <span>Followers</span>
              </div>
              <div>
                <strong>{profile.engagement}%</strong>
                <span>Engagement</span>
              </div>
              <div>
                <strong>{profile.quality}%</strong>
                <span>Real audience</span>
              </div>
            </div>
            <AIResult title="Why this connection makes sense">
              <p>
                {profile.audience}% of {profile.name.split(" ")[0]}’s audience
                is based in {profile.country}. Their{" "}
                {profile.category.toLowerCase()} content, {profile.engagement}%
                engagement rate and {profile.quality}% audience quality make
                them a thoughtful candidate for your next campaign.
              </p>
              <span className="muted">
                Sample provider insights · No account connection needed
              </span>
            </AIResult>
            <h3 className="mt">Audience at a glance</h3>
            {[
              ["Local audience", profile.audience],
              ["Ages 18–34", 72],
              ["Authentic followers", profile.quality],
            ].map(([label, value]) => (
              <div className="audience-bar" key={String(label)}>
                <div>
                  <span>{label}</span>
                  <b>{value}%</b>
                </div>
                <div className="progress">
                  <span style={{ width: value + "%" }} />
                </div>
              </div>
            ))}
            <div className="profile-rate">
              <div>
                <h3>Collaboration estimate</h3>
                <p>
                  1{" "}
                  {profile.platform === "YouTube"
                    ? "video"
                    : "Reel or short-form video"}{" "}
                  · Fee agreed per campaign
                </p>
              </div>
              <strong>{money(profile.fee)}</strong>
            </div>
            <Button
              className="full-width"
              disabled={!has("campaigns")}
              onClick={() => {
                setSelected([profile.id]);
                setProfile(null);
                setCampaignModal(true);
              }}
            >
              Add to a campaign
              <Icon name="ArrowRight" size={16} />
            </Button>
            <p className="source-note">
              Fictional profile and metrics. Portrait used as illustrative
              imagery.
            </p>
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
            gridTemplateColumns: `repeat(${Math.min(selected.length, 3)},1fr)`,
          }}
        >
          {creators
            .filter((c) => selected.includes(c.id))
            .slice(0, 3)
            .map((c) => (
              <div key={c.id}>
                <Avatar id={c.id} size={70} />
                <h3>{c.name}</h3>
                <p className="muted">
                  {c.category} · {c.country}
                </p>
                {[
                  ["Brand fit", `${c.match}%`],
                  ["Followers", compact(c.followers)],
                  ["Engagement", `${c.engagement}%`],
                  ["Real audience", `${c.quality}%`],
                  ["Estimated fee", money(c.fee)],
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
        description={`Add ${selected.length} creator${selected.length === 1 ? "" : "s"} to a campaign shortlist. Invitations are reviewed and sent from the campaign.`}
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
              setCampaignModal(false);
              router.push("/campaigns/new");
            }}
          >
            Create new campaign
          </Button>
          <Button
            disabled={!target || !has("campaigns")}
            onClick={() => {
              const c = campaigns.find((c) => c.id === target);
              if (c) {
                updateCampaign(c.id, {
                  selected: [...new Set([...c.selected, ...selected])],
                  shortlistApproved: false,
                });
                log(
                  "Matching & lead generation",
                  "Creators shortlisted",
                  `${selected.length} creators added`,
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
