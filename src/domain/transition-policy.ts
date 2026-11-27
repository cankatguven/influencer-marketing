import { hasPermission } from "./selectors";
import type { AppState,Campaign,Participation,Stage } from "./types";
import { canTransition } from "./workflow";
/** Return a user-facing reason when a requested transition violates the workflow. */
export function transitionError(
  s: AppState,
  c: Campaign | undefined,
  p: Participation | undefined,
  creatorId: string,
  stage: Stage,
  patch: Partial<Participation>,
): string | null {
  if (!c || !p || !canTransition(p.stage, stage)) {
    return "This step is not available yet. Complete the previous step first.";
  }
  if (c.status !== "Active") {
    return "This campaign is not active. Resume it to continue.";
  }
  const creatorActions: Stage[] = [
    "contract",
    "declined",
    "script",
    "script_review",
    "content_review",
    "published",
  ];
  if (
    s.mode === "creator" &&
    (!creatorActions.includes(stage) || s.activeCreator !== creatorId)
  ) {
    return "This action needs brand approval.";
  }
  const brandActions: Stage[] = [
    "content",
    "script_revision",
    "content_revision",
    "publish",
    "published",
    "paid",
  ];
  if (s.mode === "brand" && !brandActions.includes(stage)) {
    return "This step belongs to the creator.";
  }
  if (
    (stage === "publish" && c.type !== "Fixed") ||
    (stage === "published" &&
      c.type === "Fixed" &&
      (s.mode !== "creator" || p.stage !== "publish")) ||
    (stage === "published" &&
      c.type === "UGC" &&
      (s.mode !== "brand" || p.stage !== "content_review"))
  ) {
    return "Follow the delivery steps for this campaign format.";
  }
  const next = { ...p, ...patch };
  const missing =
    stage === "script" && !next.signedName?.trim()
      ? "Confirm the agreement before writing your script."
      : stage === "script_review" && next.script.trim().length < 150
        ? "Add your campaign script before submitting for review."
        : stage === "content_review" && !next.fileName
          ? "Attach your content before submitting for review."
          : stage === "published" && c.type === "Fixed" && !next.publishedUrl
            ? "Add your published content link first."
            : stage === "paid" &&
                (!next.invoice?.trim() || !next.paymentDetails?.trim())
              ? "An invoice and payment details are required before payment."
              : null;
  if (missing) {
    return missing;
  }
  if (
    s.mode === "brand" &&
    !hasPermission(s, stage === "paid" ? "finance" : "reviews")
  ) {
    return "Your role does not have permission for this action.";
  }

  return null;
}
