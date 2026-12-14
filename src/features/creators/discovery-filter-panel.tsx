"use client";

import { Button, Field, Icon, Input } from "@/components/ui";
import { Select } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/cn";
import { writeDraft } from "@/infrastructure/session-drafts";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type {
  LookupAccountType,
  LookupContact,
  LookupContentType,
  LookupGender,
  LookupPlatform,
  LookupSearchFilters,
  LookupSortBy,
} from "./creator-lookup-types";
import {
  accountTypes,
  ageRanges,
  audienceAgeRanges,
  audienceShares,
  contactOptions,
  contentTypes,
  credibilityOptions,
  engagementMaximums,
  engagementMinimums,
  formatRange,
  genders,
  growthOptions,
  languages,
  likeMinimums,
  panelCounts,
  parseRange,
  postedWithin,
  postMinimums,
  sortOptions,
} from "./discovery-filters";
import { LookupPicker } from "./lookup-picker";

/** Everything except the toolbar's own controls (platform, keyword, followers, views). */
export type AdvancedFilters = Omit<
  LookupSearchFilters,
  "platform" | "keyword" | "keywordScope" | "minFollowers" | "maxFollowers" | "minViews" | "market"
> & { market?: string };
export const defaultAdvanced: AdvancedFilters = { individualsOnly: true };

export const similarSearchKey = (tenantId: string) => `discovery:${tenantId}:run-search`;

/** Points discovery at creators like `handle`; the page runs that one search on arrival. */
export function prepareSimilarSearch(tenantId: string, platform: LookupPlatform, handle: string) {
  writeDraft(`discovery:${tenantId}:main-filters`, { scope: "bio", followers: "", views: "" });
  writeDraft(`discovery:${tenantId}:advanced-filters`, {
    ...defaultAdvanced,
    similarTo: handle,
  } satisfies AdvancedFilters);
  writeDraft(similarSearchKey(tenantId), { platform, handle });
}

const tabs = [
  ["creator", "Creator", "UserRound"],
  ["audience", "Audience", "UsersRound"],
  ["content", "Content", "FileText"],
  ["performance", "Performance", "TrendingUp"],
] as const;
type Tab = (typeof tabs)[number][0];

const num = (value: string) => (value ? Number(value) : undefined);
const opt = <T extends string>(value: string) => (value || undefined) as T | undefined;

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="discovery-filter-toggle">
      <span>
        <strong>{label}</strong>
        <small>{hint}</small>
      </span>
      <Toggle label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

/** Two controls side by side: a value and the minimum audience share it must reach. */
function ShareField({
  label,
  hint,
  children,
  share,
  defaultShare,
  enabled,
  onShare,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  share?: number;
  defaultShare: number;
  enabled: boolean;
  onShare: (value: number) => void;
}) {
  return (
    <div className="field discovery-share-field" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="discovery-share-row">
        {children}
        <Select
          aria-label={`${label} share`}
          className="discovery-share"
          value={String(share ?? defaultShare)}
          disabled={!enabled}
          onChange={(e) => onShare(Number(e.target.value))}
          options={audienceShares}
        />
      </div>
      {hint && <small>{hint}</small>}
    </div>
  );
}

/** One compact "Filters" control; the provider's remaining filters open in a tabbed popover. */
export function DiscoveryFilterPanel({
  platform,
  value,
  onChange,
}: {
  platform: LookupSearchFilters["platform"];
  value: AdvancedFilters;
  onChange: (value: AdvancedFilters) => void;
}) {
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("creator");
  const counts = panelCounts({ platform, keyword: "", ...value, market: value.market ?? "" });
  const set = (patch: Partial<AdvancedFilters>) => onChange({ ...value, ...patch });
  const instagram = platform === "instagram";
  const youtube = platform === "youtube";
  const socialOnly = youtube ? "Instagram and TikTok only" : undefined;

  useLayoutEffect(() => {
    if (!open || !trigger.current || !panel.current) return;
    const popup = panel.current;
    function position() {
      const rect = trigger.current!.getBoundingClientRect();
      const margin = 10;
      const width = Math.min(580, window.innerWidth - margin * 2);
      Object.assign(popup.style, {
        width: `${width}px`,
        left: `${Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin))}px`,
        top: `${rect.bottom + 6}px`,
        maxHeight: `${Math.max(280, window.innerHeight - rect.bottom - 6 - margin)}px`,
      });
    }
    position();
    const scroll = (event: Event) => {
      if (!popup.contains(event.target as Node)) position();
    };
    window.addEventListener("resize", position);
    document.addEventListener("scroll", scroll, true);
    return () => {
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", scroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="discovery-filter-trigger"
        popoverTarget={panelId}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <Icon name="SlidersHorizontal" size={15} />
        Filters
        {counts.total > 0 && (
          <span className="discovery-filter-count">{counts.total}</span>
        )}
      </button>
      <div
        ref={panel}
        id={panelId}
        popover="auto"
        role="dialog"
        aria-label="More filters"
        className="discovery-filter-panel"
        onToggle={(event) => setOpen(event.newState === "open")}
      >
        {/* Title and section tabs stay pinned while a long tab scrolls. */}
        <div className="discovery-filter-top">
        <div className="discovery-filter-head">
          <strong>More filters</strong>
          <button
            type="button"
            className="text-link"
            disabled={!counts.total}
            onClick={() =>
              onChange({ ...defaultAdvanced, individualsOnly: value.individualsOnly })
            }
          >
            Clear all
          </button>
        </div>
        <div className="discovery-filter-tabs" role="tablist" aria-label="Filter groups">
          {tabs.map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={cn(tab === id && "active")}
              onClick={() => {
                setTab(id);
                panel.current?.scrollTo({ top: 0 });
              }}
            >
              <Icon name={icon} size={15} />
              {label}
              {counts[id] > 0 && <span>{counts[id]}</span>}
            </button>
          ))}
        </div>
        </div>

        <div className="discovery-filter-body" role="tabpanel" aria-label={tab}>
          {tab === "creator" && (
            <>
              <div className="discovery-filter-grid">
                <Field label="Location" hint="Where the creator is based.">
                  <LookupPicker
                    kind="locations"
                    label="Location"
                    placeholder="Country, region or city"
                    allowFreeText
                    value={value.market ? { value: value.marketId ?? "", label: value.market } : null}
                    onChange={(option) =>
                      set({ market: option?.label, marketId: option?.value || undefined })
                    }
                  />
                </Field>
                <Field label="Language" hint="The language they post in.">
                  <LookupPicker
                    kind="languages"
                    label="Language"
                    placeholder="Any language"
                    fallback={languages.filter((l) => l.value)}
                    value={
                      value.language
                        ? { value: value.language, label: value.languageName ?? value.language }
                        : null
                    }
                    onChange={(option) =>
                      set({ language: option?.value, languageName: option?.label })
                    }
                  />
                </Field>
                <Field label="Gender">
                  <Select
                    aria-label="Gender"
                    clearable
                    value={value.gender ?? ""}
                    onChange={(e) => set({ gender: opt<LookupGender>(e.target.value) })}
                    options={genders}
                  />
                </Field>
                <Field label="Age">
                  <Select
                    aria-label="Age"
                    clearable
                    value={formatRange(value.minAge, value.maxAge)}
                    onChange={(e) => {
                      const { min, max } = parseRange(e.target.value);
                      set({ minAge: min, maxAge: max });
                    }}
                    options={ageRanges}
                  />
                </Field>
                <Field label="Account type" hint={instagram ? undefined : "Instagram only"}>
                  <Select
                    aria-label="Account type"
                    clearable
                    value={instagram ? (value.accountType ?? "") : ""}
                    disabled={!instagram}
                    onChange={(e) => set({ accountType: opt<LookupAccountType>(e.target.value) })}
                    options={accountTypes}
                  />
                </Field>
                <Field label="Interests" hint={instagram ? undefined : "Instagram only"}>
                  <LookupPicker
                    kind="interests"
                    label="Interests"
                    placeholder="e.g. Fitness & Yoga"
                    multiple
                    disabled={!instagram}
                    value={(value.interests ?? []).map((v) => ({ value: v, label: v }))}
                    onChange={(options) =>
                      set({ interests: options.map((o) => o.value) })
                    }
                  />
                </Field>
                <Field
                  label="Similar to"
                  hint="Ranks results by likeness to this creator."
                  className="discovery-filter-wide"
                >
                  <Input
                    placeholder="@handle"
                    value={value.similarTo ?? ""}
                    maxLength={65}
                    onChange={(e) => set({ similarTo: e.target.value || undefined })}
                  />
                </Field>
              </div>
              <div className="discovery-filter-toggles">
                <Switch
                  label="Verified only"
                  hint="Platform-verified accounts"
                  checked={!!value.verifiedOnly}
                  onChange={(on) => set({ verifiedOnly: on || undefined })}
                />
                <Switch
                  label="Individuals only"
                  hint="Hide brands, agencies and stores"
                  checked={!!value.individualsOnly}
                  onChange={(on) => set({ individualsOnly: on || undefined })}
                />
              </div>
            </>
          )}

          {tab === "audience" && (
            <>
              <p className="discovery-filter-note">
                Who follows the creator. Each filter needs at least the chosen share of the audience to match.
              </p>
              <div className="discovery-filter-grid">
                <ShareField
                  label="Audience location"
                  share={value.audienceLocationPct}
                  defaultShare={20}
                  enabled={!!value.audienceLocation}
                  onShare={(v) => set({ audienceLocationPct: v })}
                >
                  <LookupPicker
                    kind="locations"
                    label="Audience location"
                    placeholder="Country or city"
                    allowFreeText
                    value={
                      value.audienceLocation
                        ? { value: value.audienceLocationId ?? "", label: value.audienceLocation }
                        : null
                    }
                    onChange={(option) =>
                      set({
                        audienceLocation: option?.label,
                        audienceLocationId: option?.value || undefined,
                      })
                    }
                  />
                </ShareField>
                <ShareField
                  label="Audience language"
                  share={value.audienceLanguagePct}
                  defaultShare={30}
                  enabled={!!value.audienceLanguage}
                  onShare={(v) => set({ audienceLanguagePct: v })}
                >
                  <LookupPicker
                    kind="languages"
                    label="Audience language"
                    placeholder="Any language"
                    fallback={languages.filter((l) => l.value)}
                    value={
                      value.audienceLanguage
                        ? {
                            value: value.audienceLanguage,
                            label: value.audienceLanguageName ?? value.audienceLanguage,
                          }
                        : null
                    }
                    onChange={(option) =>
                      set({
                        audienceLanguage: option?.value,
                        audienceLanguageName: option?.label,
                      })
                    }
                  />
                </ShareField>
                <ShareField
                  label="Audience gender"
                  share={value.audienceGenderPct}
                  defaultShare={50}
                  enabled={!!value.audienceGender}
                  onShare={(v) => set({ audienceGenderPct: v })}
                >
                  <Select
                    aria-label="Audience gender"
                    clearable
                    value={value.audienceGender ?? ""}
                    onChange={(e) => set({ audienceGender: opt<LookupGender>(e.target.value) })}
                    options={genders}
                  />
                </ShareField>
                <ShareField
                  label="Audience age"
                  share={value.audienceAgePct}
                  defaultShare={30}
                  enabled={(value.audienceMinAge ?? value.audienceMaxAge) !== undefined}
                  onShare={(v) => set({ audienceAgePct: v })}
                >
                  <Select
                    aria-label="Audience age"
                    clearable
                    value={formatRange(value.audienceMinAge, value.audienceMaxAge)}
                    onChange={(e) => {
                      const { min, max } = parseRange(e.target.value);
                      set({ audienceMinAge: min, audienceMaxAge: max });
                    }}
                    options={audienceAgeRanges}
                  />
                </ShareField>
                <Field label="Real followers" hint={socialOnly ?? "Share of followers that are genuine."}>
                  <Select
                    aria-label="Real followers"
                    clearable
                    disabled={youtube}
                    value={youtube ? "" : (value.minCredibility?.toString() ?? "")}
                    onChange={(e) => set({ minCredibility: num(e.target.value) })}
                    options={credibilityOptions}
                  />
                </Field>
                <Field label="Audience similar to" hint="Followers like this creator's.">
                  <Input
                    placeholder="@handle"
                    value={value.audienceLike ?? ""}
                    maxLength={65}
                    onChange={(e) => set({ audienceLike: e.target.value || undefined })}
                  />
                </Field>
              </div>
            </>
          )}

          {tab === "content" && (
            <div className="discovery-filter-grid">
              <Field label="Bio must include all" hint="Comma-separated; every word must appear.">
                <Input
                  placeholder="e.g. vegan, recipes"
                  value={value.bioAll ?? ""}
                  maxLength={200}
                  onChange={(e) => set({ bioAll: e.target.value || undefined })}
                />
              </Field>
              <Field label="Bio must not include" hint="Hide bios with any of these.">
                <Input
                  placeholder="e.g. agency, giveaway"
                  value={value.bioNone ?? ""}
                  maxLength={200}
                  onChange={(e) => set({ bioNone: e.target.value || undefined })}
                />
              </Field>
              <Field label="Hashtags" hint={socialOnly ?? "Used in their posts; comma-separated."}>
                <Input
                  placeholder="e.g. skincare, cleanbeauty"
                  value={youtube ? "" : (value.hashtags ?? "")}
                  disabled={youtube}
                  maxLength={200}
                  onChange={(e) => set({ hashtags: e.target.value || undefined })}
                />
              </Field>
              <Field label="Topics" hint="Works best on YouTube.">
                <LookupPicker
                  kind="topics"
                  label="Topics"
                  placeholder="e.g. Beauty"
                  platform={platform}
                  multiple
                  value={value.topics ?? []}
                  onChange={(options) =>
                    set({ topics: options.map(({ value, label }) => ({ value, label })) })
                  }
                />
              </Field>
              <Field label="Last posted">
                <Select
                  aria-label="Last posted"
                  clearable
                  value={value.postedWithinDays?.toString() ?? ""}
                  onChange={(e) => set({ postedWithinDays: num(e.target.value) })}
                  options={postedWithin}
                />
              </Field>
              <Field label="Posts">
                <Select
                  aria-label="Posts"
                  clearable
                  value={value.minPosts?.toString() ?? ""}
                  onChange={(e) => set({ minPosts: num(e.target.value) })}
                  options={postMinimums}
                />
              </Field>
              <Field label="Content type" hint={youtube ? "Applies to the views, likes and engagement filters." : "YouTube only"}>
                <Select
                  aria-label="Content type"
                  clearable
                  disabled={!youtube}
                  value={youtube ? (value.contentType ?? "") : ""}
                  onChange={(e) => set({ contentType: opt<LookupContentType>(e.target.value) })}
                  options={contentTypes}
                />
              </Field>
            </div>
          )}

          {tab === "performance" && (
            <>
              <div className="discovery-filter-grid">
                <Field label="Engagement rate">
                  <Select
                    aria-label="Engagement rate"
                    clearable
                    value={value.minEngagement?.toString() ?? ""}
                    onChange={(e) => set({ minEngagement: num(e.target.value) })}
                    options={engagementMinimums}
                  />
                </Field>
                <Field label="Maximum engagement" hint="Unusually high rates can signal bought engagement.">
                  <Select
                    aria-label="Maximum engagement"
                    clearable
                    value={value.maxEngagement?.toString() ?? ""}
                    onChange={(e) => set({ maxEngagement: num(e.target.value) })}
                    options={engagementMaximums}
                  />
                </Field>
                <Field label="Average likes">
                  <Select
                    aria-label="Average likes"
                    clearable
                    value={value.minLikes?.toString() ?? ""}
                    onChange={(e) => set({ minLikes: num(e.target.value) })}
                    options={likeMinimums}
                  />
                </Field>
                <Field label="Follower growth">
                  <Select
                    aria-label="Follower growth"
                    clearable
                    value={value.minGrowth ? `${value.growthMonths}:${value.minGrowth}` : ""}
                    onChange={(e) => {
                      const [months, percent] = e.target.value.split(":").map(Number);
                      set({ growthMonths: months || undefined, minGrowth: percent || undefined });
                    }}
                    options={growthOptions}
                  />
                </Field>
                <Field
                  label="Rank results by"
                  hint={value.similarTo ? "Ignored while “Similar to” is set." : undefined}
                  className="discovery-filter-wide"
                >
                  <Select
                    aria-label="Rank results by"
                    clearable
                    value={value.sortBy ?? ""}
                    onChange={(e) => set({ sortBy: opt<LookupSortBy>(e.target.value) })}
                    options={sortOptions}
                  />
                </Field>
              </div>
              <div className="field discovery-contacts" role="group" aria-label="Contact channels">
                <span>Contact channels</span>
                <div className="filter-chips">
                  {contactOptions.map((option) => {
                    const on = (value.contacts ?? []).includes(option.value) ||
                      (option.value === "EMAIL" && !!value.emailRequired);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={on}
                        className={cn(on && "selected")}
                        onClick={() => {
                          const current = new Set<LookupContact>(value.contacts ?? []);
                          if (value.emailRequired) current.add("EMAIL");
                          if (on) current.delete(option.value);
                          else current.add(option.value);
                          set({ contacts: [...current], emailRequired: undefined });
                        }}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                <small>Only creators who list every selected channel publicly.</small>
              </div>
              <div className="discovery-filter-toggles">
                <Switch
                  label="New creators only"
                  hint="Hide creators already unlocked in your account"
                  checked={!!value.excludeOwned}
                  onChange={(on) => set({ excludeOwned: on || undefined })}
                />
              </div>
            </>
          )}
        </div>

        <div className="discovery-filter-foot">
          <Button type="submit" onClick={() => panel.current?.hidePopover()}>
            Show creators
          </Button>
        </div>
      </div>
    </>
  );
}
