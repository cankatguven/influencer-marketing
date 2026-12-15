"use client";
import Link from "next/link";
import { useQueryState, useConversationSelection, updateQuery } from "@/hooks/use-navigation-state";
import { useSessionState } from "@/hooks/use-session-state";

import {
ButtonLink,
Card,
CardHeader,
TabBar,
Textarea,
} from "@/components/ui";

import { MediaPreview } from "@/components/media/media-preview";
import {
AIButton,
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
import { creatorDirectory } from "@/features/creators/creator-directory";
import { now,reviewScript,stageLabel,uid } from "@/lib/model";
import { useStore } from "@/lib/store";
import { useEffect, useState } from "react";

export function Content() {
  const {
    campaigns,
    tenant,
    has,
    move,
    patchParticipation,
    runAI,
    busy,
    log,
    toast,
  } = useStore();
  const creators = creatorDirectory(tenant);
  const [selected, setSelected] = useConversationSelection();
  const [checks, setChecks] = useState<ReturnType<typeof reviewScript> | null>(
    null,
  );
  const [decision, setDecision] = useState<"approve" | "revise" | null>(null);
  const [error, setError] = useState("");
  const [campaignFilter, setCampaignFilter] = useQueryState("campaignFilter", "all");
  const all = campaigns
    .flatMap((c) =>
      c.participants.map((p) => ({
        c,
        p,
        creator: creators.find((cr) => cr.id === p.creatorId)!,
        key: c.id + ":" + p.creatorId,
      })),
    )
    .filter((v) => !["invited", "contract", "declined"].includes(v.p.stage));
  const selectedStage = all.find((v) => v.key === selected)?.p.stage;
  const defaultTab = selectedStage && ["publish", "published", "paid"].includes(selectedStage) ? "Approved"
    : selectedStage && !selectedStage.endsWith("_review") ? "In progress" : "Needs review";
  const [tab] = useQueryState("tab", defaultTab, { values: ["Needs review", "In progress", "Approved"] });
  const filtered = all.filter(
    (v) =>
      (campaignFilter === "all" || v.c.id === campaignFilter) &&
      (tab === "Needs review"
        ? v.p.stage.endsWith("_review")
        : tab === "In progress"
          ? [
              "script",
              "script_revision",
              "content",
              "content_revision",
            ].includes(v.p.stage)
          : ["publish", "published", "paid"].includes(v.p.stage)),
  );
  const current = filtered.find((v) => v.key === selected) || filtered[0];
  const scriptMode =
    current &&
    ["script", "script_review", "script_revision"].includes(current.p.stage);
  const isReview = current?.p.stage.endsWith("_review");
  const [feedback, setFeedback] = useSessionState(`review:${tenant.id}:${current?.key}:${current?.p.stage}:${current?.p.version}`, "");
  useEffect(() => {
    setChecks(null);
    setDecision(null);
    setError("");
  }, [current?.key, current?.p.stage, current?.p.version]);
  function decide() {
    if (!current) return;
    if (decision === "revise" && !feedback.trim()) {
      setError("Give the creator a clear reason and a next step.");
      return;
    }
    if (
      decision === "approve" &&
      checks?.some((c) => !c.pass) &&
      !feedback.trim()
    ) {
      setError("Explain why you are approving despite the flagged items.");
      return;
    }
    const stage =
      decision === "revise"
        ? scriptMode
          ? "script_revision"
          : "content_revision"
        : scriptMode
          ? "content"
          : current.c.type === "UGC"
            ? "published"
            : "publish";
    const reason =
      feedback.trim() ||
      (scriptMode
        ? "Script approved. Your creative direction is aligned — you can begin production."
        : current.c.type === "UGC"
          ? "Content approved. Your UGC assets are ready for the brand."
          : "Content approved. You are ready to publish and add your live link.");
    if (
      move(current.c.id, current.p.creatorId, stage, {
        feedback: reason,
        messages: [
          ...current.p.messages,
          {
            id: uid(),
            sender: "brand",
            text: reason,
            channel: "Campaign",
            time: now(),
          },
        ],
      })
    ) {
      log(
        scriptMode ? "Script vs Brief Check" : "Content Analysis",
        decision === "revise" ? "Changes requested" : "Brand approval",
        reason,
        current.c.id,
      );
      toast(
        decision === "revise"
          ? "Feedback shared. The creator can revise and resubmit."
          : "Approved. Your creator’s next step is ready.",
      );
      setDecision(null);
      setChecks(null);
      setFeedback("");
    }
  }
  return (
    <>
      <PageHead
        eyebrow="A LITTLE HUMAN JUDGMENT"
        title="Make room for great work."
        description="AI looks after the details. You decide what feels right for your brand."
        actions={
          <Badge tone="amber">
            {all.filter((v) => v.p.stage.endsWith("_review")).length} decisions
            waiting
          </Badge>
        }
      />
      <TabBar>
        <div className="tab-buttons">
          {["Needs review", "In progress", "Approved"].map((t) => (
            <button
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => {
                updateQuery({ tab: t, campaign: null, creator: null });
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {campaigns.some((c) => c.id === campaignFilter) && (
          <Link
            href={`/campaigns/${campaignFilter}`}
            className="text-link review-filter-link"
          >
            View campaign
            <Icon name="ArrowUpRight" size={14} />
          </Link>
        )}
        <Select
          aria-label="Review campaign filter"
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
        >
          <option value="all">All campaigns</option>
          {campaigns.filter((c) => !c.publicInfo).map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>
      </TabBar>
      {filtered.length && current ? (
        <div className="review-layout">
          <Card as="aside" className="review-list">
            {filtered.map((v) => (
              <button
                key={v.key}
                className={current.key === v.key ? "selected" : ""}
                onClick={() => setSelected(v.key)}
              >
                <Avatar id={v.creator.id} size={42} />
                <div>
                  <strong>{v.creator.name}</strong>
                  <span>{v.c.title}</span>
                  <small>
                    {stageLabel[v.p.stage]} · v{v.p.version}
                  </small>
                </div>
                <Icon name="ChevronRight" size={15} />
              </button>
            ))}
          </Card>
          <Card as="section" className="review-content">
            <CardHeader>
              <div>
                <Link
                  href={`/campaigns/${current.c.id}`}
                  className="card-eyebrow review-campaign-link"
                  aria-label={`Open campaign ${current.c.title}`}
                >
                  {current.c.title}
                  <Icon name="ArrowUpRight" size={13} />
                </Link>
                <h2>
                  {current.creator.name}’s{" "}
                  {scriptMode ? "creative script" : "content"}
                </h2>
                <p>
                  {current.c.deliverable} · {current.c.market}
                </p>
              </div>
              <Badge tone="neutral">Version {current.p.version}</Badge>
            </CardHeader>
            {scriptMode ? (
              <div className="script-preview">
                <span className="eyebrow">THE CREATOR’S WORDS</span>
                <pre>
                  {current.p.script ||
                    "The creator is still working on their script."}
                </pre>
              </div>
            ) : (
              <div className="content-media-layout p-[20px] flex flex-col gap-[20px]">
                <MediaPreview
                  participation={current.p}
                  creatorId={current.creator.id}
                  large
                />
                <div className="content-transcript">
                  <span className="eyebrow">SCRIPT & CREATIVE CONTEXT</span>
                  <pre>{current.p.script}</pre>
                  {current.p.publishedUrl && (
                    <a
                      className="text-link"
                      href={current.p.publishedUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open published content
                      <Icon name="ExternalLink" size={14} />
                    </a>
                  )}
                </div>
              </div>
            )}
            {current.p.feedback && (
              <div className="previous-feedback">
                <Icon name="MessageSquare" size={17} />
                <div>
                  <strong>Latest brand feedback</strong>
                  <p>{current.p.feedback}</p>
                </div>
              </div>
            )}
            <div className="brief-reference">
              <details>
                <summary>
                  <Icon name="BookOpen" size={15} />
                  View the approved brief
                  <Icon name="ChevronDown" size={15} />
                </summary>
                <pre>{current.c.brief}</pre>
              </details>
            </div>
          </Card>
          <Card as="aside" className="review-ai">
            <CardHeader>
              <div>
                <span className="eyebrow">A SECOND PAIR OF EYES</span>
                <h3>Before you decide</h3>
              </div>
              <Icon name="Sparkles" size={21} />
            </CardHeader>
            <p className="muted">
              Review the {scriptMode ? "script" : "submitted content context"}{" "}
              against the brief, product facts and brand direction.
            </p>
            <AIButton
              busy={busy === "script" || busy === "content"}
              onClick={() =>
                runAI(scriptMode ? "script" : "content", () =>
                  setChecks(
                    reviewScript(
                      current.p.script,
                      current.c,
                      tenant.ruleVersion >= 2,
                    ),
                  ),
                )
              }
            >
              Run {scriptMode ? "script" : "content"} check
            </AIButton>
            {checks && (
              <>
                <div className="review-score">
                  <strong>
                    {checks.filter((c) => c.pass).length}/{checks.length}
                  </strong>
                  <span>brief checks aligned</span>
                  <Badge tone={checks.every((c) => c.pass) ? "green" : "amber"}>
                    {checks.every((c) => c.pass)
                      ? "Ready for your decision"
                      : "Needs a closer look"}
                  </Badge>
                </div>
                <div className="review-checks">
                  {checks.map((ch) => (
                    <div key={ch.label}>
                      <Icon
                        name={ch.pass ? "CheckCircle2" : "AlertCircle"}
                        size={18}
                        className={ch.pass ? "positive" : "warning"}
                      />
                      <div>
                        <strong>{ch.label}</strong>
                        {!ch.pass && <p>{ch.detail}</p>}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="source-note">
                  <Icon name="Info" size={13} />
                  {scriptMode
                    ? "Text-based checks of this script."
                    : "Demo review uses the script and submission context; it does not analyze video pixels or transcribe audio."}{" "}
                  AI advises; your team approves.
                </div>
              </>
            )}
            {isReview && (
              <div className="review-decisions">
                <Field label="A note for your creator">
                  <Textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="What’s working? What needs a little refinement?"
                  />
                </Field>
                <Button
                  className="full-width"
                  icon="Check"
                  disabled={
                    !has("reviews") || !checks || current.c.status !== "Active"
                  }
                  onClick={() => {
                    setDecision("approve");
                    setError("");
                  }}
                >
                  Approve {scriptMode ? "script" : "content"}
                </Button>
                <Button
                  variant="secondary"
                  className="full-width"
                  icon="MessageSquare"
                  disabled={!has("reviews") || current.c.status !== "Active"}
                  onClick={() => {
                    setDecision("revise");
                    setError("");
                  }}
                >
                  Request changes
                </Button>
                {!checks && (
                  <small className="muted">
                    Run the AI check before approval.
                  </small>
                )}
              </div>
            )}
          </Card>
        </div>
      ) : (
        <Empty
          title={
            tab === "Needs review"
              ? "All caught up. Nicely done."
              : "Nothing here just yet."
          }
          description={
            tab === "Needs review"
              ? "Your creators’ next submissions will appear here. You can continue the story from Creator view."
              : "Campaign content will appear as your collaborations progress."
          }
          icon="CheckCheck"
          action={
            <ButtonLink variant="secondary" href="/creator">
              Open creator view
              <Icon name="ArrowUpRight" size={15} />
            </ButtonLink>
          }
        />
      )}
      <Modal
        open={!!decision}
        onClose={() => setDecision(null)}
        title={
          decision === "approve"
            ? `Approve this ${scriptMode ? "script" : "content"}?`
            : "A little clarity helps great work."
        }
        description={
          decision === "approve"
            ? scriptMode
              ? "The creator will be able to begin content production."
              : current?.c.type === "UGC"
                ? "The approved UGC delivery will become eligible for invoicing."
                : "The creator will be able to publish and submit their live link."
            : "Your feedback goes directly to the creator, who can revise and resubmit."
        }
      >
        <Field
          label={decision === "revise" ? "Required feedback" : "Approval note"}
        >
          <Textarea
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder={
              decision === "revise"
                ? "Please add a close-up of the texture and mention the product name…"
                : "A thoughtful note for your creator…"
            }
          />
        </Field>
        {decision === "approve" && checks?.some((ch) => !ch.pass) && (
          <p className="warning">
            Some checks are flagged. Add your reason for approving this version.
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setDecision(null)}>
            Keep reviewing
          </Button>
          <Button onClick={decide}>
            {decision === "approve" ? "Confirm approval" : "Send feedback"}
          </Button>
        </div>
      </Modal>
    </>
  );
}
