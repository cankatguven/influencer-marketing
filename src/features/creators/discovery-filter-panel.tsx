"use client";

import { Button, Field, Icon, Input } from "@/components/ui";
import { Select } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type {
  LookupAccountType,
  LookupGender,
  LookupSearchFilters,
} from "./creator-lookup-types";
import {
  accountTypes,
  advancedCount,
  ageRanges,
  engagementMinimums,
  formatRange,
  genders,
  languages,
  markets,
  parseRange,
} from "./discovery-filters";

export type AdvancedFilters = Pick<
  LookupSearchFilters,
  | "language"
  | "gender"
  | "minAge"
  | "maxAge"
  | "minEngagement"
  | "accountType"
  | "similarTo"
  | "verifiedOnly"
  | "emailRequired"
  | "individualsOnly"
>;
export const defaultAdvanced: AdvancedFilters = { individualsOnly: true };

/** One compact "Filters" control; the less common provider filters open in a popover. */
export function DiscoveryFilterPanel({
  platform,
  market,
  value,
  onMarketChange,
  onChange,
}: {
  platform: LookupSearchFilters["platform"];
  market: string;
  value: AdvancedFilters;
  onMarketChange: (market: string) => void;
  onChange: (value: AdvancedFilters) => void;
}) {
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const count = advancedCount({ platform, market, keyword: "", ...value });
  const set = (patch: Partial<AdvancedFilters>) =>
    onChange({ ...value, ...patch });
  const instagram = platform === "instagram";

  useLayoutEffect(() => {
    if (!open || !trigger.current || !panel.current) return;
    const popup = panel.current;
    function position() {
      const rect = trigger.current!.getBoundingClientRect();
      const margin = 10;
      const width = Math.min(520, window.innerWidth - margin * 2);
      Object.assign(popup.style, {
        width: `${width}px`,
        left: `${Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin))}px`,
        top: `${rect.bottom + 6}px`,
        maxHeight: `${Math.max(240, window.innerHeight - rect.bottom - 6 - margin)}px`,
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
        {count > 0 && <span className="discovery-filter-count">{count}</span>}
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
        <div className="discovery-filter-head">
          <strong>More filters</strong>
          <button
            type="button"
            className="text-link"
            disabled={!count}
            onClick={() => {
              onMarketChange("");
              onChange({ ...defaultAdvanced, individualsOnly: value.individualsOnly });
            }}
          >
            Clear all
          </button>
        </div>
        <div className="discovery-filter-grid">
          <Field label="Location">
            <Select
              aria-label="Market filter"
              value={market}
              onChange={(e) => onMarketChange(e.target.value)}
              clearable
              options={markets.map((v) => ({ value: v, label: v || "Any market" }))}
            />
          </Field>
          <Field label="Language">
            <Select
              aria-label="Language"
              value={value.language ?? ""}
              onChange={(e) => set({ language: e.target.value || undefined })}
              clearable
              options={languages}
            />
          </Field>
          <Field label="Gender">
            <Select
              aria-label="Gender"
              value={value.gender ?? ""}
              onChange={(e) =>
                set({ gender: (e.target.value || undefined) as LookupGender })
              }
              clearable
              options={genders}
            />
          </Field>
          <Field label="Age">
            <Select
              aria-label="Age"
              value={formatRange(value.minAge, value.maxAge)}
              onChange={(e) => {
                const { min, max } = parseRange(e.target.value);
                set({ minAge: min, maxAge: max });
              }}
              clearable
              options={ageRanges}
            />
          </Field>
          <Field label="Engagement rate">
            <Select
              aria-label="Engagement rate"
              value={value.minEngagement?.toString() ?? ""}
              onChange={(e) =>
                set({
                  minEngagement: e.target.value
                    ? Number(e.target.value)
                    : undefined,
                })
              }
              clearable
              options={engagementMinimums}
            />
          </Field>
          <Field
            label="Account type"
            hint={instagram ? undefined : "Instagram only"}
          >
            <Select
              aria-label="Account type"
              value={instagram ? (value.accountType ?? "") : ""}
              disabled={!instagram}
              onChange={(e) =>
                set({
                  accountType: (e.target.value ||
                    undefined) as LookupAccountType,
                })
              }
              clearable
              options={accountTypes}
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
              maxLength={61}
              onChange={(e) => set({ similarTo: e.target.value || undefined })}
            />
          </Field>
        </div>
        <div className="discovery-filter-toggles">
          {(
            [
              ["verifiedOnly", "Verified only", "Platform-verified accounts"],
              ["emailRequired", "Public email", "Creators you can contact directly"],
              ["individualsOnly", "Individuals only", "Hide brands, agencies and stores"],
            ] as const
          ).map(([key, label, hint]) => (
            <div className="discovery-filter-toggle" key={key}>
              <span>
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
              <Toggle
                label={label}
                checked={!!value[key]}
                onChange={(checked) => set({ [key]: checked || undefined })}
              />
            </div>
          ))}
        </div>
        <div className="discovery-filter-foot">
          <Button
            type="submit"
            onClick={() => panel.current?.hidePopover()}
          >
            Show creators
          </Button>
        </div>
      </div>
    </>
  );
}
