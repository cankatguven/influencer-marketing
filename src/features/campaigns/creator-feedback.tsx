"use client";
import { Button, Icon, Textarea } from "@/components/ui";
import type { Campaign, Creator, CreatorFeedback as Feedback } from "@/domain/types";
import { useSessionState } from "@/hooks/use-session-state";
import { useStore } from "@/lib/store";

const fits = [
  ["good", "Good fit", "ThumbsUp"],
  ["poor", "Not a fit", "ThumbsDown"],
] as const;
type Draft = Pick<Feedback, "note" | "fit">;

/** The team's own opinion on a creator for this campaign. It never changes the match score. */
export function CreatorFeedback({ campaign, creator }: { campaign: Campaign; creator: Creator }) {
  const { tenant, has, updateCampaign, log, toast } = useStore();
  const saved = campaign.creatorFeedback?.[creator.id];
  // An unfinished note survives closing the panel.
  const [draft, setDraft] = useSessionState<Draft | null>(
    `creator-feedback:${tenant.id}:${campaign.id}:${creator.id}`,
    null,
  );
  const value: Draft = draft ?? { note: saved?.note ?? "", fit: saved?.fit };
  const note = value.note.trim();
  const changed = note !== (saved?.note ?? "") || value.fit !== saved?.fit;
  const locked = !has("campaigns");

  function save() {
    const { [creator.id]: _previous, ...rest } = campaign.creatorFeedback ?? {};
    const empty = !note && !value.fit;
    updateCampaign(campaign.id, {
      creatorFeedback: empty
        ? rest
        : { ...rest, [creator.id]: { note, ...(value.fit && { fit: value.fit }), savedAt: new Date().toISOString() } },
    });
    setDraft(null);
    if (empty) return toast("Feedback removed.");
    log(
      "Matching & lead generation",
      "Creator feedback saved",
      [creator.name, fits.find(([id]) => id === value.fit)?.[1], note].filter(Boolean).join(" · "),
      campaign.id,
    );
    toast("Feedback saved with this campaign.");
  }

  return (
    <section className="creator-feedback-form" aria-label="Give feedback">
      <h3>Give feedback</h3>
      <p>Is {creator.name} right for this campaign?</p>
      <div className="feedback-fit" role="group" aria-label="Creator fit">
        {fits.map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={value.fit === id}
            disabled={locked}
            onClick={() => setDraft({ ...value, fit: value.fit === id ? undefined : id })}
          >
            <Icon name={icon} size={14} />
            {label}
          </button>
        ))}
      </div>
      <Textarea
        aria-label="Your feedback"
        rows={3}
        maxLength={1000}
        disabled={locked}
        placeholder="What works, what doesn’t, or what you would like to see instead…"
        value={value.note}
        onChange={(event) => setDraft({ ...value, note: event.target.value })}
      />
      <div className="creator-feedback-actions">
        <small>
          {saved && !changed
            ? `Saved ${new Date(saved.savedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
            : "Saved with this campaign. It does not change the match score."}
        </small>
        <Button size="sm" disabled={locked || !changed} onClick={save}>
          {saved ? "Update feedback" : "Save feedback"}
        </Button>
      </div>
    </section>
  );
}
