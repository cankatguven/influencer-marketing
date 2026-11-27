"use client";
import { Select } from "./select";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStore, saveFile } from "@/lib/store";
import {
  creators,
  money,
  stageLabel,
  sampleScript,
  reviewScript,
  uid,
  now,
  type Campaign,
  type Participation,
} from "@/lib/model";
import {
  Icon,
  Avatar,
  Button,
  Badge,
  PageHead,
  AIButton,
  AIResult,
  Field,
  Modal,
  Empty,
} from "./ui";
import { MediaPreview } from "./operations";
export function CreatorPortal() {
  const { state, transact, toast } = useStore();
  const router = useRouter();
  const path = usePathname();
  const creator =
    creators.find((c) => c.id === state.activeCreator) || creators[0];
  const [tab, setTab] = useState("Collaborations");
  const [selected, setSelected] = useState("");
  const [name, setName] = useState(state.creatorProfile.name);
  const [email, setEmail] = useState(state.creatorProfile.email);
  const [joinName, setJoinName] = useState("");
  const [joinEmail, setJoinEmail] = useState("");
  const [handle, setHandle] = useState("");
  const [magic, setMagic] = useState(false);
  const [error, setError] = useState("");
  const collaborations = state.campaigns.filter((c) =>
    c.participants.some((p) => p.creatorId === creator.id),
  );
  const current = collaborations.find((c) => c.id === selected);
  const payments = collaborations
    .map((c) => ({
      c,
      p: c.participants.find((p) => p.creatorId === creator.id)!,
    }))
    .filter((v) => !["invited", "declined", "contract"].includes(v.p.stage));
  useEffect(() => {
    setSelected("");
  }, [creator.id]);
  function openCollaboration(c: Campaign) {
    setSelected(c.id);
    transact((s) => {
      s.activeTenant = c.tenantId;
    });
  }
  function returnToBrand(c?: Campaign) {
    transact((s) => {
      s.mode = "brand";
      if (c) s.activeTenant = c.tenantId;
      s.memberId = "owner";
    });
    router.push(c ? `/content?campaign=${c.id}&creator=${creator.id}` : "/");
  }
  return (
    <div className="creator-portal">
      <header className="creator-header">
        <Link href="/creator" className="brand" onClick={() => setSelected("")}>
          <span className="brand-symbol">f</span>
          <span>forma.</span>
          <span className="creator-brand-divider" />
          <small>For creators</small>
        </Link>
        <div className="inline">
          <Badge tone="neutral">Demo creator portal</Badge>
          <Select
            value={creator.id}
            aria-label="Preview as creator"
            onChange={(e) =>
              transact((s) => {
                s.activeCreator = e.target.value;
              })
            }
          >
            {creators.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <button
            className="btn btn-secondary creator-brand-switch"
            onClick={() => returnToBrand(current)}
          >
            Brand workspace
            <Icon name="ArrowUpRight" size={15} />
          </button>
          <Avatar id={creator.id} size={35} />
        </div>
      </header>
      {path === "/creator/join" ? (
        <main className="creator-join">
          <div className="creator-join-art">
            <span className="eyebrow">
              A LITTLE LESS ADMIN. A LOT MORE YOU.
            </span>
            <h1>
              Your creativity.
              <br />
              <em>Your next chapter.</em>
            </h1>
            <p>
              A simple space for the brands you work with. Just the essentials,
              when you need them.
            </p>
            <div className="join-portraits">
              <img
                src="/images/creator-maya.jpg"
                alt="Illustrative creator portrait"
              />
              <img
                src="/images/creator-sofia.jpg"
                alt="Illustrative creator portrait"
              />
            </div>
          </div>
          <div className="panel padded">
            {!magic ? (
              <>
                <h2>Make yourself at home.</h2>
                <p className="muted">
                  No social account connection. No lengthy forms.
                </p>
                <Field label="Your name">
                  <input
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="How should we call you?"
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={joinEmail}
                    onChange={(e) => setJoinEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </Field>
                <Field label="Social handle (optional)">
                  <input
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@yourhandle"
                  />
                </Field>
                {error && <p className="form-error">{error}</p>}
                <Button
                  className="full-width"
                  icon="Mail"
                  onClick={() => {
                    if (
                      !joinName.trim() ||
                      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(joinEmail)
                    ) {
                      setError("Add your name and a valid email address.");
                      return;
                    }
                    setMagic(true);
                    setError("");
                  }}
                >
                  Continue with email
                </Button>
                <p className="source-note">Demo sign-up · no email is sent</p>
              </>
            ) : (
              <>
                <span className="success-icon">
                  <Icon name="Mail" size={30} />
                </span>
                <h2>Your next step is ready.</h2>
                <p className="muted">
                  A real workspace would send a secure sign-in link to{" "}
                  <strong>{joinEmail}</strong>. Use the demo link below to
                  preview your portal with the sample creator’s collaborations.
                </p>
                <Button
                  className="full-width"
                  onClick={() => {
                    transact((s) => {
                      s.creatorProfile = {
                        name: joinName,
                        email: joinEmail,
                        registered: true,
                      };
                      s.activeCreator = "maya";
                    });
                    toast(
                      "Demo profile created. You are previewing Maya’s sample collaborations.",
                    );
                    router.push("/creator");
                  }}
                >
                  Open demo sign-in link
                  <Icon name="ArrowRight" size={16} />
                </Button>
              </>
            )}
            <Link href="/creator" className="text-link mt">
              Already here? Return to your portal
            </Link>
          </div>
        </main>
      ) : (
        <main className="creator-main">
          {!current ? (
            <>
              <div className="creator-welcome">
                <div>
                  <span className="eyebrow">YOUR CREATIVITY. YOUR SPACE.</span>
                  <h1>
                    Hey {creator.name.split(" ")[0]},<br />
                    let’s make something <em>good.</em>
                  </h1>
                  <p>
                    A clear brief. A direct conversation. More room to do your
                    thing.
                  </p>
                </div>
                <div className="creator-welcome-art">
                  <span>
                    Made by you.
                    <br />
                    <em>Meant to connect.</em>
                  </span>
                  <Icon name="Sparkles" size={49} />
                </div>
              </div>
              <div className="tabs">
                {["Collaborations", "My payments", "My profile"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={tab === t ? "active" : ""}
                  >
                    {t}
                  </button>
                ))}
                <Link href="/creator/join" className="text-link toolbar-end">
                  Preview simple sign-up
                  <Icon name="ArrowUpRight" size={14} />
                </Link>
              </div>
              {tab === "Collaborations" ? (
                <>
                  <div className="section-head">
                    <div>
                      <h2>A little something to look forward to.</h2>
                      <p>
                        Your invitations and ongoing collaborations, all here.
                      </p>
                    </div>
                    <Badge tone="neutral">
                      {collaborations.length} collaborations
                    </Badge>
                  </div>
                  <div className="creator-collaborations">
                    {collaborations.map((c) => {
                      const p = c.participants.find(
                        (p) => p.creatorId === creator.id,
                      )!;
                      const brand = state.tenants.find(
                        (t) => t.id === c.tenantId,
                      )!;
                      return (
                        <button
                          key={c.id}
                          className="collaboration-card"
                          onClick={() => openCollaboration(c)}
                        >
                          <div className="collaboration-image">
                            <img
                              src={`/images/${c.cover}.jpg`}
                              alt={c.product}
                            />
                            <Badge
                              tone={
                                p.stage === "invited"
                                  ? "purple"
                                  : p.stage === "paid"
                                    ? "green"
                                    : "neutral"
                              }
                            >
                              {p.stage === "invited"
                                ? "A new invitation"
                                : stageLabel[p.stage]}
                            </Badge>
                          </div>
                          <div className="collaboration-body">
                            <span className="card-eyebrow">
                              {brand.name} · {c.type} collaboration
                            </span>
                            <h3>{c.title}</h3>
                            <p>{c.deliverable}</p>
                            <div className="collaboration-meta">
                              <span>
                                <Icon name="CalendarDays" size={14} />
                                {c.end}
                              </span>
                              <strong>{money(p.fee, c.currency)}</strong>
                            </div>
                            <div className="collaboration-cta">
                              {p.stage === "invited"
                                ? "Take a look"
                                : p.stage === "paid"
                                  ? "View completed work"
                                  : "Pick up where you left off"}
                              <Icon name="ArrowRight" size={16} />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {!collaborations.length && (
                    <Empty
                      title="Good connections take a little time."
                      description="Your brand invitations will appear here. In the demo, invite this creator from a brand campaign."
                      icon="Heart"
                    />
                  )}
                </>
              ) : tab === "My payments" ? (
                <>
                  <div className="creator-wallet">
                    <div>
                      <span>Paid to you</span>
                      <strong>
                        {money(
                          payments
                            .filter((v) => v.p.stage === "paid")
                            .reduce((s, v) => s + v.p.fee, 0),
                        )}
                      </strong>
                      <small>Completed demo payments</small>
                    </div>
                    <div>
                      <span>On the way</span>
                      <strong>
                        {money(
                          payments
                            .filter((v) => v.p.stage === "published")
                            .reduce((s, v) => s + v.p.fee, 0),
                        )}
                      </strong>
                      <small>After invoice and payment approval</small>
                    </div>
                    <div>
                      <span>Work in progress</span>
                      <strong>
                        {money(
                          payments
                            .filter(
                              (v) => !["paid", "published"].includes(v.p.stage),
                            )
                            .reduce((s, v) => s + v.p.fee, 0),
                        )}
                      </strong>
                      <small>Your agreed collaboration fees</small>
                    </div>
                  </div>
                  <section className="panel">
                    {payments.length ? (
                      payments.map(({ c, p }) => (
                        <div className="creator-payment-row" key={c.id}>
                          <span className="small-icon mint">
                            <Icon name="Wallet" size={21} />
                          </span>
                          <div>
                            <strong>{c.title}</strong>
                            <span>
                              {
                                state.tenants.find((t) => t.id === c.tenantId)
                                  ?.name
                              }{" "}
                              · {p.invoice || "Invoice not submitted"}
                            </span>
                          </div>
                          <Badge
                            tone={
                              p.stage === "paid"
                                ? "green"
                                : p.stage === "published"
                                  ? "amber"
                                  : "neutral"
                            }
                          >
                            {p.stage === "paid"
                              ? "Paid"
                              : p.stage === "published" && p.paymentDetails
                                ? "Awaiting brand payment"
                                : p.stage === "published"
                                  ? "Add payment details"
                                  : "Work in progress"}
                          </Badge>
                          <strong>{money(p.fee, c.currency)}</strong>
                          <button
                            className="text-link"
                            onClick={() => openCollaboration(c)}
                          >
                            View
                            <Icon name="ArrowRight" size={15} />
                          </button>
                        </div>
                      ))
                    ) : (
                      <Empty
                        title="Your good work will show up here."
                        description="Accept a collaboration to see its fee and payment progress."
                        icon="Wallet"
                      />
                    )}
                  </section>
                </>
              ) : (
                <section className="panel padded creator-profile-form">
                  <h2>Just the essentials.</h2>
                  <p className="muted">
                    Your public audience data is already available. Share extra
                    details only when a collaboration needs them.
                  </p>
                  <Field label="Display name">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </Field>
                  <Field label="Contact email">
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                    />
                  </Field>
                  <div className="demo-note">
                    <Icon name="ShieldCheck" size={20} />
                    <p>
                      No Instagram or TikTok connection required. Payment
                      details and agreements are collected inside the relevant
                      collaboration.
                    </p>
                  </div>
                  {error && <p className="form-error">{error}</p>}
                  <Button
                    onClick={() => {
                      if (
                        !name.trim() ||
                        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                      ) {
                        setError("Enter a display name and valid email.");
                        return;
                      }
                      transact((s) => {
                        s.creatorProfile = { name, email, registered: true };
                      });
                      toast("Profile updated.");
                      setError("");
                    }}
                  >
                    Save profile
                  </Button>
                </section>
              )}
            </>
          ) : (
            <>
              <button className="back-link" onClick={() => setSelected("")}>
                <Icon name="ArrowLeft" size={15} />
                All collaborations
              </button>
              <CreatorTask
                campaign={current}
                participation={current.participants.find(
                  (p) => p.creatorId === creator.id,
                )!}
                onBrandView={() => returnToBrand(current)}
              />
            </>
          )}
        </main>
      )}
      <footer className="creator-footer">
        <Link href="/creator" className="brand small-brand">
          forma.
        </Link>
        <span>A little less admin. A lot more creating.</span>
        <Badge tone="neutral">Presentation mode</Badge>
      </footer>
    </div>
  );
}
function CreatorTask({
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
  const creator = creators.find((cr) => cr.id === p.creatorId)!;
  const brand = state.tenants.find((t) => t.id === c.tenantId)!;
  const [script, setScript] = useState(p.script);
  const [checks, setChecks] = useState<ReturnType<typeof reviewScript> | null>(
    null,
  );
  const [signedName, setSignedName] = useState("");
  const [consent, setConsent] = useState(false);
  const [decline, setDecline] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [url, setUrl] = useState(p.publishedUrl || "");
  const [paymentName, setPaymentName] = useState("");
  const [account, setAccount] = useState("");
  const [invoice, setInvoice] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [briefHelp, setBriefHelp] = useState(false);
  const active = c.status === "Active";
  const stage = p.stage;
  useEffect(() => {
    setScript(p.script);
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
        description={`${c.deliverable} · Due ${c.end}`}
        actions={
          <Badge tone={stage === "paid" ? "green" : "purple"}>
            {stageLabel[stage]}
          </Badge>
        }
      />
      {!active && (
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
        <section className="panel padded creator-task">
          {stage === "invited" ? (
            <>
              <span className="large-ai-icon">
                <Icon name="Heart" size={26} />
              </span>
              <h2>A little invitation to make something good.</h2>
              <p className="muted">
                {brand.name} thinks your voice would be a lovely fit for{" "}
                {c.product}. Have a look at the brief, the fee and what’s
                involved.
              </p>
              <div className="invitation-terms">
                <div>
                  <Icon name="Wallet" size={21} />
                  <span>Your fixed fee</span>
                  <strong>{money(p.fee, c.currency)}</strong>
                </div>
                <div>
                  <Icon name="Clapperboard" size={21} />
                  <span>Your deliverables</span>
                  <strong>{c.deliverable}</strong>
                </div>
                <div>
                  <Icon name="CalendarDays" size={21} />
                  <span>Your timeline</span>
                  <strong>{c.end}</strong>
                </div>
              </div>
              <h3>The idea, in their words.</h3>
              <pre className="brief-text">{c.brief}</pre>
              <div className="dialog-actions">
                <Button
                  variant="secondary"
                  disabled={!active}
                  onClick={() => setDecline(true)}
                >
                  Not this time
                </Button>
                <Button
                  disabled={!active}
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
                    ["Creator fee", money(p.fee, c.currency)],
                    ["Delivery date", c.end],
                    ["Usage rights", "30 days · Brand organic channels"],
                    ["Revisions", "1 consolidated revision round"],
                    ["Payment", "After approved delivery and invoice"],
                    ["Disclosure", "Clear paid-partnership label required"],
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
                <input
                  value={signedName}
                  onChange={(e) => setSignedName(e.target.value)}
                  placeholder={creator.name}
                />
              </Field>
              <label className="checkbox-label">
                <input
                  type="checkbox"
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
              <div className="panel-head no-padding">
                <div>
                  <h2>Your voice. Their idea.</h2>
                  <p>Shape the story in a way that feels like you.</p>
                </div>
                <AIButton
                  busy={busy === "assistant"}
                  onClick={() =>
                    runAI("assistant", () => {
                      setScript(sampleScript(c.product, brand.name));
                      setChecks(null);
                    })
                  }
                >
                  Help me get started
                </AIButton>
              </div>
              {p.feedback && (
                <div className="creator-feedback">
                  <Icon name="MessageSquare" size={18} />
                  <div>
                    <strong>A note from {brand.name}</strong>
                    <p>{p.feedback}</p>
                  </div>
                </div>
              )}
              <textarea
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
                <div className="submission-summary">
                  <Icon
                    name={
                      stage === "script_review" ? "FileText" : "Clapperboard"
                    }
                    size={23}
                  />
                  <div>
                    <strong>
                      {stage === "script_review"
                        ? "Creative script"
                        : p.fileName}
                    </strong>
                    <span>Version {p.version} · Submitted for review</span>
                  </div>
                  <Icon name="CheckCircle2" size={19} />
                </div>
              </div>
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
                      <input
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
                    <input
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
                <input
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
                      <input
                        value={paymentName}
                        onChange={(e) => setPaymentName(e.target.value)}
                        placeholder={creator.name}
                      />
                    </Field>
                    <Field label="Demo payment reference">
                      <input
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                        placeholder="Demo account •••• 2048"
                      />
                    </Field>
                  </div>
                  <Field label="Invoice reference">
                    <input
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
                <Link className="btn btn-secondary" href="/payments">
                  Open brand payments
                  <Icon name="ArrowUpRight" size={15} />
                </Link>
              </div>
            </>
          ) : null}
        </section>
        <aside className="creator-brief-panel">
          <section className="panel padded">
            <div className="inline">
              <span className="workspace-icon">{brand.initials}</span>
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
            <details className="brief-details">
              <summary>
                Read the campaign brief
                <Icon name="ChevronDown" size={14} />
              </summary>
              <pre>{c.brief}</pre>
            </details>
            {p.script && (
              <details className="brief-details">
                <summary>
                  Your submitted script
                  <Icon name="ChevronDown" size={14} />
                </summary>
                <pre>{p.script}</pre>
              </details>
            )}
            <div className="context-detail">
              <span>Your fee</span>
              <strong>{money(p.fee)}</strong>
            </div>
            <div className="context-detail">
              <span>Delivery date</span>
              <strong>{c.end}</strong>
            </div>
            <AIButton
              busy={busy === "assistant"}
              onClick={() => runAI("assistant", () => setBriefHelp(!briefHelp))}
            >
              Help me understand the brief
            </AIButton>
            {briefHelp && (
              <div className="brief-help">
                <strong>Your three essentials</strong>
                <ol>
                  <li>Show {c.product} in your own everyday routine.</li>
                  <li>
                    Create {c.deliverable.toLowerCase()} and submit by {c.end}.
                  </li>
                  <li>
                    Keep claims personal, label the partnership, and wait for
                    brand approval.
                  </li>
                </ol>
              </div>
            )}
          </section>
          <section className="panel padded creator-messages">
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
            <textarea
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
          </section>
        </aside>
      </div>
      <Modal
        open={decline}
        onClose={() => setDecline(false)}
        title="Not the right fit this time?"
        description="A quick note helps the brand understand. Your decision will be shared directly."
      >
        <Field label="A note for the brand (optional)">
          <textarea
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
