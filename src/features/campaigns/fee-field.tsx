"use client";
import { useEffect, useId } from "react";
import { Input } from "@/components/ui";
import type { Creator } from "@/domain/types";
import { useTypicalViews } from "@/features/creators/use-typical-views";
import { money } from "@/lib/model";
import { useStore } from "@/lib/store";
import { suggestFee } from "./fee-suggestion";

/** Said once above a list of fees, so each row only needs its own figures. */
export const FEE_METHOD =
  "Suggested fees are a starting offer: each creator’s typical views at German market prices, plus the work you ask for. Usage rights and exclusivity are extra. Change any fee you like.";

/**
 * The fee for one creator. It starts with our suggestion; once the brand types its own
 * figure, that one stays and the suggestion is only offered next to it.
 */
export function FeeField({
  creator,
  label = "Suggested fee",
  currency,
  deliverable,
  ugc,
  suggest,
  fill = true,
}: {
  creator: Creator;
  label?: string;
  currency: string;
  deliverable: string;
  ugc: boolean;
  /** Creators who are only listed, not considered, are not looked up. */
  suggest: boolean;
  /** False once the fee is part of an approval or an invitation. */
  fill?: boolean;
}) {
  const { tenant, has, transact } = useStore();
  const hint = useId();
  const active = suggest && currency === "EUR" && has("campaigns");
  const views = useTypicalViews(creator.id, active);
  const suggestion =
    active && views !== undefined
      ? suggestFee({ views, followers: creator.followers }, deliverable, ugc)
      : null;
  const save = (fee: number, suggested: boolean) =>
    transact((state) => {
      const target = state.tenants
        .find((item) => item.id === tenant.id)
        ?.lookupCreators?.find((item) => item.id === creator.id);
      if (target) Object.assign(target, { fee, feeSuggested: suggested });
    }, "campaigns");

  // An empty fee the brand has not touched, or our own earlier suggestion for other work.
  const open = creator.feeSuggested ?? creator.fee <= 0;
  const amount = suggestion?.amount;
  useEffect(() => {
    if (amount && open && (fill || creator.fee <= 0) && creator.fee !== amount) save(amount, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, open, fill, creator.fee]);

  const range = suggestion && (suggestion.low === suggestion.high
    ? money(suggestion.low, currency)
    : `${money(suggestion.low, currency)}–${suggestion.high.toLocaleString("en-US")}`);
  return (
    <div className="fee-field">
      <label className="lookup-fee">
        {label} ({currency})
        <Input
          aria-label={`${label} for ${creator.name}`}
          aria-describedby={active ? hint : undefined}
          type="number"
          min="1"
          step="1"
          placeholder={active && views === undefined ? "Estimating…" : undefined}
          value={creator.fee || ""}
          onChange={(event) => {
            const fee = Number(event.target.value);
            save(Number.isFinite(fee) && fee > 0 ? fee : 0, false);
          }}
        />
      </label>
      {active && (
        <small id={hint}>
          {views === undefined ? (
            "Reading typical views…"
          ) : suggestion ? (
            <>
              <b>{range}</b> · {suggestion.basis}
              {creator.fee !== suggestion.amount && !open && (
                <button type="button" className="text-link" onClick={() => save(suggestion.amount, true)}>
                  Use {money(suggestion.amount, currency)}
                </button>
              )}
            </>
          ) : (
            "Not enough data for a suggestion"
          )}
        </small>
      )}
    </div>
  );
}
