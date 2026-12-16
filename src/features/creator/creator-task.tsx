"use client";
import { useSessionState } from "@/hooks/use-session-state";
import {
ButtonLink,
Card,
CardHeader,
Checkbox,
Input,
Textarea,
} from "@/components/ui";

import { TenantLogo } from "@/components/brand/tenant-logo";
import { MediaPreview } from "@/components/media/media-preview";
import { creatorDirectory } from "@/features/creators/creator-directory";
import {
AIButton,
AIResult,
Badge,
Button,
Empty,
Field,
Icon,
Modal,
PageHead,
} from "@/components/ui";
import {
money,
now,
reviewScript,
stageLabel,
uid,
type Campaign,
type Participation,
} from "@/lib/model";
import { saveFile,useStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { commissionOf, earnings } from "@/features/campaigns/campaign-formats";
import { assistantFor, draftScript } from "./assistant-answers";
import { CreatorAssistant } from "./creator-assistant";
import { useContentFile } from "./use-content-file";
import { briefDay, collaborationTerms } from "./creator-brief";
import { CreatorBriefView, Rows } from "./creator-brief-view";

export function CreatorTask({
  campaign: c,
  participation: p,
  onBrandView,
}: {
  campaign: Campaign;
  participation: Participation;
  onBrandView: () => void;
}) {
  const { state, move, patchParticipation, runAI, busy, log, toast } =
    useStore();
  const brand = state.tenants.find((t) => t.id === c.tenantId)!;
  const creators = creatorDirectory(brand);
  const creator = creators.find((cr) => cr.id === p.creatorId)!;
  const draftKey = `creator:${c.tenantId}:${c.id}:${p.creatorId}:${p.stage}:${p.version}`;
  const [script, setScript] = useSessionState(`${draftKey}:script`, p.script);
  const [checks, setChecks] = useState<ReturnType<typeof reviewScript> | null>(
    null,
  );
  const [signedName, setSignedName] = useState("");
  const [consent, setConsent] = useState(false);
  const [briefRead, setBriefRead] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [decline, setDecline] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [url, setUrl] = useSessionState(`${draftKey}:url`, p.publishedUrl || "");
  const [paymentName, setPaymentName] = useState("");
  const [account, setAccount] = useState("");
  const [invoice, setInvoice] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useSessionState(`${draftKey}:message`, "");
  const active = c.status === "Active";
  const stage = p.stage;
  useEffect(() => {
    setChecks(null);
    setError("");
  }, [c.id, p.stage, p.version]);
  const phase = ["invited", "contract"].includes(stage)
    ? 0
    : ["script", "script_review", "script_revision"].includes(stage)
      ? 1
      : ["content", "content_review", "content_revision"].includes(stage)
        ? 2
        : 3;
  const contentFile = useContentFile(p.fileId);
  const assistant = brand.agents.assistant
    ? assistantFor({ c, p, brand: brand.name, script, strict: brand.ruleVersion >= 2, file: contentFile })
    : null;
  /** An opening line takes the place of the current hook, or goes first. */
  function useOpening(line: string) {
    const hook = /^(\[[^\]\n]*hook[^\]\n]*\]).*$/im;
    setScript(hook.test(script) ? script.replace(hook, (_, label) => `${label} ${line}`) : [line, script].filter(Boolean).join("\n\n"));
    setChecks(null);
    toast("Added to your script.");
  }
  function submitScript() {
    if (script.trim().length < 150) {
      setError(
        "Give your brand a little more detail: at least 150 characters.",
      );
      return;
    }
    if (
      move(c.id, p.creatorId, "script_review", {
        script,
        version: stage === "script_revision" ? p.version + 1 : p.version,
        feedback: "",
        messages: [
          ...p.messages,
          {
            id: uid(),
            sender: "creator",
            text:
              stage === "script_revision"
                ? "I’ve revised my script based on your feedback. Ready for another look!"
                : "My script is ready for your review. Let me know what you think!",
            channel: "Campaign",
            time: now(),
          },
        ],
      })
    ) {
      toast("Script shared with your brand. You’ll see their feedback here.");
      setError("");
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setError("Choose an image or video file.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError("Keep the demo upload under 25 MB.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const id = await saveFile(file);
      patchParticipation(c.id, p.creatorId, {
        fileName: file.name,
        fileId: id,
      });
      toast("Your content is attached and saved in this browser.");
    } catch {
      setError(
        "Could not save the file. Try a smaller file or use demo content.",
      );
    } finally {
      setUploading(false);
    }
  }
  return (
    <>
      <PageHead
        eyebrow={`${brand.name.toUpperCase()} × ${creator.name.toUpperCase()}`}
        title={c.title}
        description={`${c.deliverable} · Due ${briefDay(c.end)}`}
        actions={
          <Badge tone={stage === "paid" ? "green" : "purple"}>
            {stageLabel[stage]}
          </Badge>
        }
      />
      {!active && stage !== "paid" && (
        <div className="readonly-banner">
          <Icon name="Pause" size={16} />
          This campaign is {c.status.toLowerCase()}. Your brand will let you
          know when it’s ready to continue.
        </div>
      )}
      <div className="creator-steps">
        {[
          "A good fit",
          "Your script",
          "Your content",
          c.type === "UGC" ? "Deliver & get paid" : "Publish & get paid",
        ].map((s, i) => (
          <div
            key={s}
            className={phase === i ? "current" : phase > i ? "complete" : ""}
          >
            <span>{phase > i ? <Icon name="Check" size={15} /> : i + 1}</span>
            {s}
          </div>
        ))}
      </div>
      <div className="creator-task-layout">
        <div className="creator-task-main">
        <Card as="section" padding="default" className="creator-task">
          {stage === "invited" ? (
            <>
              <span className="large-ai-icon">
                <Icon name="Heart" size={26} />
              </span>
              <h2>A little invitation to make something good.</h2>
              <p className="muted">
                {brand.name} thinks your voice would be a lovely fit for{" "}
                {c.product}. Take your time with the brief, the fee and what’s
                involved before you decide.
              </p>
              <div className="invitation-terms">
                <div>
                  <Icon name="Wallet" size={21} />
                  <span>{commissionOf(c) ? `Your base fee + ${commissionOf(c)}% commission` : "Your fixed fee"}</span>
                  <strong>{money(p.fee, c.currency)}</strong>
                </div>
                <div>
                  <Icon name="Clapperboard" size={21} />
                  <span>Your deliverables</span>
                  <strong>{c.deliverable}</strong>
                </div>
                <div>
                  <Icon name="CalendarDays" size={21} />
                  <span>Your delivery date</span>
                  <strong>{briefDay(c.end)}</strong>
                </div>
              </div>
              <CreatorBriefView campaign={c} />
              <section className="creator-brief-part" aria-label="Your terms">
                <h3>Your terms</h3>
                <p>You’ll see these again in the agreement, the next step after accepting.</p>
                <Rows items={collaborationTerms(c, p)} />
              </section>
              <label className="checkbox-label creator-brief-confirm">
                <Checkbox
                  checked={briefRead}
                  disabled={!active}
                  onChange={(e) => setBriefRead(e.target.checked)}
                />
                <span>
                  I’ve read the full brief, including the must-haves, what to
                  avoid and my terms.
                </span>
              </label>
              <div className="dialog-actions">
                <Button
                  variant="secondary"
                  disabled={!active}
                  onClick={() => setDecline(true)}
                >
                  Not this time
                </Button>
                <Button
                  disabled={!active || !briefRead}
                  icon="Check"
                  onClick={() => {
                    if (move(c.id, p.creatorId, "contract"))
                      toast("Lovely! Review the simple agreement next.");
                  }}
                >
                  Accept invitation
                </Button>
              </div>
            </>
          ) : stage === "declined" ? (
            <Empty
              title="Sometimes, it’s just not the right fit."
              description="Your response has been shared with the brand. There’s always another good connection ahead."
              icon="Heart"
            />
          ) : stage === "contract" ? (
            <>
              <Badge tone="green">It’s a match</Badge>
              <h2 className="mt">A clear agreement. A good beginning.</h2>
              <p className="muted">
                Here’s what you and {brand.name} are agreeing to. No extra
                paperwork until it’s needed.
              </p>
              <div className="agreement-document">
                <div className="agreement-logo">
                  {brand.name} <span>×</span> {creator.name}
                </div>
                <h3>Creator collaboration agreement</h3>
                <div className="review-summary">
                  {[
                    ["Campaign", c.title],
                    ["Deliverables", c.deliverable],
                    ...collaborationTerms(c, p),
                  ].map(([k, v]) => (
                    <div key={k}>
                      <span>{k}</span>
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
                <p className="source-note">
                  Illustrative agreement for the demo; no legal contract or
                  electronic signature is created.
                </p>
              </div>
              <Field label="Your full name">
                <Input
                  value={signedName}
                  onChange={(e) => setSignedName(e.target.value)}
                  placeholder={creator.name}
                />
              </Field>
              <label className="checkbox-label">
                <Checkbox
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  I’ve reviewed the scope, fee and usage rights, and agree to
                  continue this demo collaboration.
                </span>
              </label>
              <div className="dialog-actions">
                <Button
                  disabled={!active || !consent || signedName.trim().length < 3}
                  icon="FileCheck2"
                  onClick={() => {
                    if (
                      move(c.id, p.creatorId, "script", {
                        signedName: signedName.trim(),
                      })
                    ) {
                      log(
                        "Contracts & rights",
                        "Demo agreement signed",
                        `${signedName} · ${money(p.fee)}`,
                        c.id,
                      );
                      toast("Agreement confirmed. Time to make it your own.");
                    }
                  }}
                >
                  Confirm agreement & continue
                </Button>
              </div>
            </>
          ) : ["script", "script_revision"].includes(stage) ? (
            <>
              <CardHeader compact>
                <div>
                  <h2>Your voice. Their idea.</h2>
                  <p>Shape the story in a way that feels like you.</p>
                </div>
                <AIButton
                  busy={busy === "assistant"}
                  onClick={() =>
                    runAI("assistant", () => {
                      setScript(draftScript(c, brand.name));
                      setChecks(null);
                    })
                  }
                >
                  Help me get started
                </AIButton>
              </CardHeader>
              {p.feedback && (
                <div className="creator-feedback">
                  <Icon name="MessageSquare" size={18} />
                  <div>
                    <strong>A note from {brand.name}</strong>
                    <p>{p.feedback}</p>
                  </div>
                </div>
              )}
              <Textarea
                className="brief-editor"
                aria-label="Your campaign script"
                rows={15}
                value={script}
                onChange={(e) => {
                  setScript(e.target.value);
                  setChecks(null);
                }}
                placeholder="Start with a hook. Show the product. Make it personal…"
              />
              <div className="script-coaching">
                <AIButton
                  busy={busy === "script"}
                  disabled={!script.trim()}
                  onClick={() =>
                    runAI("script", () =>
                      setChecks(
                        reviewScript(script, c, brand.ruleVersion >= 2),
                      ),
                    )
                  }
                >
                  Check my script
                </AIButton>
                <span>{script.length} characters</span>
              </div>
              {checks && (
                <AIResult
                  title={
                    checks.every((ch) => ch.pass)
                      ? "Looking good. Your story is aligned."
                      : "A few little refinements."
                  }
                >
                  <div className="creator-script-checks">
                    {checks.map((ch) => (
                      <div key={ch.label}>
                        <Icon
                          name={ch.pass ? "CheckCircle2" : "AlertCircle"}
                          size={16}
                          className={ch.pass ? "positive" : "warning"}
                        />
                        <span>
                          <strong>{ch.label}</strong>
                          {!ch.pass && <small>{ch.detail}</small>}
                        </span>
                      </div>
                    ))}
                  </div>
                </AIResult>
              )}
              {error && <p className="form-error">{error}</p>}
              <div className="dialog-actions">
                <Button
                  variant="secondary"
                  disabled={!active}
                  onClick={() => {
                    patchParticipation(c.id, p.creatorId, { script });
                    toast("Your script draft is saved.");
                  }}
                >
                  Save draft
                </Button>
                <Button
                  disabled={!active || !script.trim()}
                  icon="Send"
                  onClick={submitScript}
                >
                  {stage === "script_revision"
                    ? "Resubmit script"
                    : "Send for brand review"}
                </Button>
              </div>
            </>
          ) : stage === "script_review" || stage === "content_review" ? (
            <>
              <div className="waiting-state">
                <span className="waiting-icon">
                  <Icon name="Clock" size={36} />
                </span>
                <Badge tone="purple">With {brand.name}</Badge>
                <h2>A little patience. Great things take a moment.</h2>
                <p>
                  Your {stage === "script_review" ? "script" : "content"} is
                  with the brand. Any feedback will appear right here, so you
                  can keep everything in one conversation.
                </p>
                {stage === "content_review" && (
                  <div className="submission-summary">
                    <Icon name="Clapperboard" size={23} />
                    <div>
                      <strong>{p.fileName}</strong>
                      <span>Version {p.version} · Submitted for review</span>
                    </div>
                    <Icon name="CheckCircle2" size={19} />
                  </div>
                )}
              </div>
              {stage === "script_review" && (
                <section className="submitted-script" aria-label="The script you sent">
                  <div>
                    <h3>The script you sent</h3>
                    <span>Version {p.version} · Submitted for review</span>
                  </div>
                  <pre>{p.script}</pre>
                </section>
              )}
              <div className="presentation-shortcut">
                <div>
                  <span className="eyebrow">CONTINUE THE PRESENTATION</span>
                  <p>Switch to the brand to review this submission.</p>
                </div>
                <Button variant="secondary" onClick={onBrandView}>
                  Open brand review
                  <Icon name="ArrowUpRight" size={15} />
                </Button>
              </div>
            </>
          ) : stage === "content" || stage === "content_revision" ? (
            <>
              <Badge tone="green">
                <Icon name="Check" size={13} />
                Your script is approved
              </Badge>
              <h2 className="mt">Time to bring your story to life.</h2>
              <p className="muted">
                Create your content, then share it for a final look before{" "}
                {c.type === "UGC" ? "delivery" : "you publish"}.
              </p>
              {p.feedback && (
                <div className="creator-feedback">
                  <Icon name="MessageSquare" size={18} />
                  <div>
                    <strong>A note from {brand.name}</strong>
                    <p>{p.feedback}</p>
                  </div>
                </div>
              )}
              {p.fileName ? (
                <div className="uploaded-content">
                  <MediaPreview participation={p} creatorId={p.creatorId} />
                  <div>
                    <h3>{p.fileName}</h3>
                    <p className="muted">Attached to this collaboration</p>
                    <label className="btn btn-secondary">
                      <Icon name="Upload" size={15} />
                      Replace content
                      <Input
                        type="file"
                        accept="image/*,video/*"
                        hidden
                        disabled={!active || uploading}
                        onChange={(e) => upload(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="upload-zone">
                  <Icon name="Upload" size={35} />
                  <h3>Your next good thing goes here.</h3>
                  <p>Video or image · Up to 25 MB in this demo</p>
                  <label className="btn btn-primary">
                    <Icon
                      name={uploading ? "LoaderCircle" : "Plus"}
                      size={15}
                    />
                    {uploading ? "Saving your file…" : "Choose your content"}
                    <Input
                      type="file"
                      accept="image/*,video/*"
                      hidden
                      disabled={!active || uploading}
                      onChange={(e) => upload(e.target.files?.[0])}
                    />
                  </label>
                  <button
                    className="text-link"
                    disabled={!active}
                    onClick={() => {
                      patchParticipation(c.id, p.creatorId, {
                        fileName: `${c.product.toLowerCase().replaceAll(" ", "-")}-v${p.version}.jpg`,
                        fileId: undefined,
                      });
                      toast("Sample content attached for your presentation.");
                    }}
                  >
                    Or use demo content
                    <Icon name="ArrowRight" size={14} />
                  </button>
                </div>
              )}
              <div className="demo-note">
                <Icon name="Lightbulb" size={19} />
                <p>
                  Show the product in natural light. Check the name, your call
                  to action and the paid partnership label. Your approved script
                  is in the brief panel.
                </p>
              </div>
              {error && <p className="form-error">{error}</p>}
              <div className="dialog-actions">
                <Button
                  disabled={!active || !p.fileName || uploading}
                  icon="Send"
                  onClick={() => {
                    if (
                      move(c.id, p.creatorId, "content_review", {
                        version:
                          stage === "content_revision"
                            ? p.version + 1
                            : p.version,
                        feedback: "",
                      })
                    )
                      toast("Your content is with the brand for a final look.");
                  }}
                >
                  {stage === "content_revision"
                    ? "Resubmit content"
                    : "Send content for review"}
                </Button>
              </div>
            </>
          ) : stage === "publish" ? (
            <>
              <span className="success-icon">
                <Icon name="CheckCheck" size={35} />
              </span>
              <h2>Your story is ready for the world.</h2>
              <p className="muted">
                {brand.name} has approved your content. Publish it to your
                agreed channel, then share the live link here.
              </p>
              <MediaPreview participation={p} creatorId={p.creatorId} />
              <Field label="Published content link">
                <Input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.instagram.com/p/…"
                />
              </Field>
              <button
                className="text-link"
                onClick={() =>
                  setUrl(`https://www.instagram.com/p/demo-${c.id}/`)
                }
              >
                Use a sample post link
                <Icon name="ArrowUpRight" size={14} />
              </button>
              {error && <p className="form-error">{error}</p>}
              <div className="dialog-actions">
                <Button
                  disabled={!active}
                  icon="Link2"
                  onClick={() => {
                    try {
                      const u = new URL(url);
                      const allowed = [
                        "instagram.com",
                        "tiktok.com",
                        "youtube.com",
                        "youtu.be",
                      ];
                      if (
                        u.protocol !== "https:" ||
                        !allowed.some(
                          (d) =>
                            u.hostname === d || u.hostname.endsWith("." + d),
                        ) ||
                        u.pathname === "/"
                      )
                        throw Error();
                      if (
                        move(c.id, p.creatorId, "published", {
                          publishedUrl: u.toString(),
                        })
                      ) {
                        toast(
                          "Published link shared. Just your payment details to go.",
                        );
                        setError("");
                      }
                    } catch {
                      setError(
                        "Add a valid HTTPS post link from Instagram, TikTok or YouTube.",
                      );
                    }
                  }}
                >
                  Share published link
                </Button>
              </div>
            </>
          ) : stage === "published" || stage === "paid" ? (
            <>
              <span className="success-icon">
                <Icon
                  name={stage === "paid" ? "Wallet" : "CheckCheck"}
                  size={35}
                />
              </span>
              <h2>
                {stage === "paid"
                  ? "Good work. A clear finish."
                  : "You made something good."}
              </h2>
              <p className="muted">
                {stage === "paid"
                  ? `Your ${money(p.fee, c.currency)} demo payment has been recorded. Thank you for bringing your creativity to ${brand.name}.`
                  : `Your ${c.type === "UGC" ? "content has been delivered" : "published work is shared"} with ${brand.name}. Add your invoice and payment reference so the brand can finish things up.`}
              </p>
              <div className="creator-fee-summary">
                <span>Your agreed fee</span>
                <strong>{money(p.fee, c.currency)}</strong>
                <Badge tone={stage === "paid" ? "green" : "amber"}>
                  {stage === "paid"
                    ? "Paid"
                    : p.paymentDetails
                      ? "Awaiting brand payment"
                      : "Payment details needed"}
                </Badge>
              </div>
              {stage === "published" && !p.paymentDetails ? (
                <>
                  <div className="demo-note">
                    <Icon name="Lock" size={17} />
                    <p>
                      For this demo, use sample payment details. No real bank or
                      identity information is needed.
                    </p>
                  </div>
                  <div className="form-grid">
                    <Field label="Payee name">
                      <Input
                        value={paymentName}
                        onChange={(e) => setPaymentName(e.target.value)}
                        placeholder={creator.name}
                      />
                    </Field>
                    <Field label="Demo payment reference">
                      <Input
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                        placeholder="Demo account •••• 2048"
                      />
                    </Field>
                  </div>
                  <Field label="Invoice reference">
                    <Input
                      value={invoice}
                      onChange={(e) => setInvoice(e.target.value)}
                      placeholder="INV-2026-001"
                    />
                  </Field>
                  <button
                    className="text-link"
                    onClick={() => {
                      setPaymentName(creator.name);
                      setAccount("Demo account •••• 2048");
                      setInvoice("INV-DEMO-" + c.id.slice(0, 6).toUpperCase());
                    }}
                  >
                    Fill with sample details
                    <Icon name="Sparkles" size={14} />
                  </button>
                  {error && <p className="form-error">{error}</p>}
                  <div className="dialog-actions">
                    <Button
                      disabled={!active}
                      onClick={() => {
                        if (
                          !paymentName.trim() ||
                          !account.trim() ||
                          !invoice.trim()
                        ) {
                          setError(
                            "Add your payee name, demo payment reference and invoice reference.",
                          );
                          return;
                        }
                        patchParticipation(c.id, p.creatorId, {
                          paymentDetails: paymentName + " · " + account,
                          invoice,
                        });
                        log(
                          "Finance & payout",
                          "Invoice submitted",
                          invoice,
                          c.id,
                        );
                        toast(
                          "Payment details shared. The brand can now approve your payment.",
                        );
                        setError("");
                      }}
                    >
                      Submit payment details
                    </Button>
                  </div>
                </>
              ) : (
                <div className="payment-ready">
                  <Icon name="FileCheck2" size={25} />
                  <div>
                    <strong>{p.invoice}</strong>
                    <p>{p.paymentDetails}</p>
                    <small>
                      {stage === "paid"
                        ? `Recorded on ${new Date(p.paymentDate || now()).toLocaleDateString("en-GB")}`
                        : "Your brand has everything it needs to approve payment."}
                    </small>
                  </div>
                </div>
              )}
              {p.publishedUrl && (
                <a
                  className="text-link mt"
                  href={p.publishedUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Your published story
                  <Icon name="ExternalLink" size={15} />
                </a>
              )}
              <div className="presentation-shortcut">
                <div>
                  <span className="eyebrow">CONTINUE THE PRESENTATION</span>
                  <p>Payment approval lives in the brand workspace.</p>
                </div>
                <ButtonLink variant="secondary" href="/payments">
                  Open brand payments
                  <Icon name="ArrowUpRight" size={15} />
                </ButtonLink>
              </div>
            </>
          ) : null}
        </Card>
        {assistant && (
          <CreatorAssistant
            key={draftKey}
            {...assistant}
            brand={brand.name}
            onUse={useOpening}
            onCopied={() => toast("Copied. Make it yours.")}
            onAskBrand={() => document.getElementById("message-brand")?.focus()}
          />
        )}
        </div>
        <aside className="creator-brief-panel">
          <Card as="section" padding="default">
            <div className="inline-group">
              <TenantLogo tenant={brand} />
              <div>
                <strong>{brand.name}</strong>
                <span className="table-sub">Your direct brand partner</span>
              </div>
            </div>
            <div className="section-divider" />
            <span className="eyebrow">THE SHARED IDEA</span>
            <h3>{c.product}</h3>
            <p className="muted">
              {c.objective} · {c.market}
            </p>
            {stage !== "invited" && (
              <Button
                className="full-width creator-brief-open"
                variant="secondary"
                icon="FileText"
                onClick={() => setBriefOpen(true)}
              >
                Read the campaign brief
              </Button>
            )}
            {/* While it is written or waiting, the script is in the middle of the page. */}
            {p.script && !["script", "script_review"].includes(stage) && (
              <details className="brief-details">
                <summary>
                  {stage === "script_revision" ? "The script you sent" : "Your approved script"}
                  <Icon name="ChevronDown" size={14} />
                </summary>
                <pre>{p.script}</pre>
              </details>
            )}
            <div className="context-detail">
              <span>Your fee</span>
              <strong>{earnings(c, p)}</strong>
            </div>
            <div className="context-detail">
              <span>Delivery date</span>
              <strong>{briefDay(c.end)}</strong>
            </div>
          </Card>
          <Card as="section" padding="default" className="creator-messages">
            <h3>A direct line to your brand.</h3>
            <p className="muted">A quick question is always welcome.</p>
            <div className="creator-message-history">
              {p.messages.slice(-4).map((m) => (
                <div
                  key={m.id}
                  className={m.sender === "creator" ? "from-creator" : ""}
                >
                  <strong>{m.sender === "brand" ? brand.name : "You"}</strong>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
            <Textarea
              id="message-brand"
              aria-label="Message to brand"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about the brief, timing or next steps…"
            />
            <Button
              className="full-width"
              variant="secondary"
              icon="Send"
              disabled={!active || !message.trim() || stage === "declined"}
              onClick={() => {
                patchParticipation(c.id, p.creatorId, {
                  messages: [
                    ...p.messages,
                    {
                      id: uid(),
                      sender: "creator",
                      text: message.trim(),
                      channel: "Campaign",
                      time: now(),
                    },
                  ],
                });
                setMessage("");
                toast("Your message is in the brand’s inbox.");
              }}
            >
              Send to {brand.name}
            </Button>
          </Card>
        </aside>
      </div>
      <Modal
        open={briefOpen}
        onClose={() => setBriefOpen(false)}
        title="The campaign brief"
        description={c.title}
        wide
      >
        {briefOpen && <CreatorBriefView campaign={c} />}
      </Modal>
      <Modal
        open={decline}
        onClose={() => setDecline(false)}
        title="Not the right fit this time?"
        description="A quick note helps the brand understand. Your decision will be shared directly."
      >
        <Field label="A note for the brand (optional)">
          <Textarea
            rows={3}
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder="The timing doesn’t work for me right now…"
          />
        </Field>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setDecline(false)}>
            Keep considering
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              move(c.id, p.creatorId, "declined", {
                feedback: declineReason,
                messages: [
                  ...p.messages,
                  {
                    id: uid(),
                    sender: "creator",
                    text:
                      declineReason ||
                      "Thank you for thinking of me. I’ll have to pass on this collaboration.",
                    channel: "Campaign",
                    time: now(),
                  },
                ],
              });
              setDecline(false);
              toast("Your response has been shared with the brand.");
            }}
          >
            Decline invitation
          </Button>
        </div>
      </Modal>
    </>
  );
}
