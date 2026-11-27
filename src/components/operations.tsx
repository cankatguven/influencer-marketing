"use client";
import { Select } from "./select";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getFile, useStore } from "@/lib/store";
import {
  creators,
  money,
  uid,
  now,
  stageLabel,
  reviewScript,
  type Campaign,
  type Participation,
} from "@/lib/model";
import {
  Icon,
  Button,
  Badge,
  Avatar,
  PageHead,
  AIButton,
  AIResult,
  Modal,
  Empty,
  Field,
  Metric,
  DownloadCSV,
} from "./ui";
export function Inbox() {
  const {
    campaigns,
    tenant,
    patchParticipation,
    has,
    runAI,
    busy,
    log,
    toast,
    transact,
  } = useStore();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState("");
  const [draft, setDraft] = useState("");
  const [channel, setChannel] = useState("Email");
  const conversations = campaigns.flatMap((c) =>
    c.participants.map((p) => ({
      c,
      p,
      key: c.id + ":" + p.creatorId,
      creator: creators.find((cr) => cr.id === p.creatorId)!,
    })),
  );
  const filtered = conversations.filter(
    (v) =>
      (filter === "all" || v.c.id === filter) &&
      `${v.creator.name} ${v.c.title}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const current = filtered.find((v) => v.key === selected) || filtered[0];
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cid = params.get("campaign");
    const creator = params.get("creator");
    if (cid && creator) setSelected(cid + ":" + creator);
  }, []);
  function send() {
    if (
      !current ||
      !draft.trim() ||
      !has("outreach") ||
      current.c.status !== "Active" ||
      current.p.stage === "declined"
    )
      return;
    patchParticipation(
      current.c.id,
      current.p.creatorId,
      {
        messages: [
          ...current.p.messages,
          {
            id: uid(),
            sender: "brand",
            text: draft.trim(),
            channel,
            time: now(),
          },
        ],
      },
      "outreach",
    );
    log(
      "Outreach messaging",
      "Message sent",
      `${channel} · ${current.creator.name}`,
      current.c.id,
    );
    setDraft("");
    toast("Message added to the demo conversation.");
  }
  return (
    <>
      <PageHead
        eyebrow="GOOD COLLABORATIONS START WITH A CONVERSATION"
        title="Keep the connection going."
        description="Every question, answer and next step — together in one place."
        actions={
          <Badge tone="neutral">
            <Icon name="MessageSquare" size={14} />
            {conversations.length} conversations
          </Badge>
        }
      />
      <div className="inbox-shell">
        <aside className="conversation-list">
          <div className="conversation-search">
            <div className="search-box">
              <Icon name="Search" size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find a conversation…"
                aria-label="Search conversations"
              />
            </div>
            <Select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter conversations by campaign"
            >
              <option value="all">All campaigns</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </div>
          {filtered.map((v) => (
            <button
              className={`conversation-item ${current?.key === v.key ? "selected" : ""}`}
              key={v.key}
              onClick={() => {
                setSelected(v.key);
                setDraft("");
              }}
            >
              <Avatar id={v.creator.id} size={42} />
              <div>
                <strong>
                  {v.creator.name}
                  <small>{v.p.messages.length || ""}</small>
                </strong>
                <span>
                  {v.p.messages.at(-1)?.text ||
                    "Your collaboration starts here."}
                </span>
                <small>{v.c.title}</small>
              </div>
            </button>
          ))}
          {!filtered.length && (
            <Empty
              title="No conversations yet"
              description="Send your first campaign invitation to get started."
              icon="MessageSquare"
            />
          )}
        </aside>
        {current ? (
          <>
            <section className="chat-main">
              <div className="chat-head">
                <Avatar id={current.creator.id} size={40} />
                <div>
                  <h3>{current.creator.name}</h3>
                  <span>
                    @{current.creator.handle} · {current.creator.country}
                  </span>
                </div>
                <Badge tone="green">{stageLabel[current.p.stage]}</Badge>
              </div>
              <div className="chat-messages">
                <div className="chat-start">
                  <Icon name="ShieldCheck" size={15} />A direct conversation
                  with {current.creator.name.split(" ")[0]}
                </div>
                {current.p.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`chat-message ${m.sender === "brand" ? "outgoing" : "incoming"}`}
                  >
                    {m.sender === "creator" && (
                      <Avatar id={current.creator.id} size={28} />
                    )}
                    <div>
                      <div className="message-bubble">{m.text}</div>
                      <small>
                        {m.sender === "brand"
                          ? tenant.name
                          : current.creator.name.split(" ")[0]}{" "}
                        · {m.channel} ·{" "}
                        {new Date(m.time).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {m.sender === "brand" && (
                          <Icon name="CheckCheck" size={13} />
                        )}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
              <div className="chat-compose">
                <div className="compose-tools">
                  <Select
                    aria-label="Message channel"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                  >
                    <option>Email</option>
                    <option>WhatsApp</option>
                    <option>Instagram DM</option>
                  </Select>
                  <AIButton
                    busy={busy === "outreach"}
                    disabled={!has("outreach")}
                    onClick={() =>
                      runAI("outreach", () => {
                        const last =
                          current.p.messages
                            .filter((m) => m.sender === "creator")
                            .at(-1)
                            ?.text.toLowerCase() || "";
                        setDraft(
                          last.includes("fee") || last.includes("pay")
                            ? `Hi ${current.creator.name.split(" ")[0]}! Your fixed fee is ${money(current.p.fee, current.c.currency)} for ${current.c.deliverable}. Payment is approved after delivery, once your invoice and payment details are ready. Everything is included in your agreement.`
                            : last.includes("when") || last.includes("deadline")
                              ? `Hi ${current.creator.name.split(" ")[0]}! The delivery date for ${current.c.title} is ${current.c.end}. Please send your script first so we can align on the direction before you start production.`
                              : `Hi ${current.creator.name.split(" ")[0]}! Thanks for being part of ${current.c.title}. We love your personal take on ${current.c.product}. Your next step is ${stageLabel[current.p.stage].toLowerCase()}. Happy to help with any questions about the brief, deliverables or timing.`,
                        );
                      })
                    }
                  >
                    Help me reply
                  </AIButton>
                </div>
                <textarea
                  aria-label="Message to creator"
                  placeholder="A little clarity, a quick check-in, a thoughtful reply…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={3}
                />
                <div className="compose-bottom">
                  <span>
                    <Icon name="Lock" size={12} />
                    Demo conversation · no external messages
                  </span>
                  <Button
                    icon="Send"
                    disabled={
                      !draft.trim() ||
                      !has("outreach") ||
                      current.c.status !== "Active" ||
                      current.p.stage === "declined"
                    }
                    onClick={send}
                  >
                    Send message
                  </Button>
                </div>
              </div>
            </section>
            <aside className="chat-context">
              <span className="eyebrow">THE SHARED CONTEXT</span>
              <img
                src={`/images/${current.c.cover}.jpg`}
                alt={current.c.product}
              />
              <h3>{current.c.title}</h3>
              <p>{current.c.product}</p>
              <div className="context-detail">
                <span>Creator fee</span>
                <strong>{money(current.p.fee)}</strong>
              </div>
              <div className="context-detail">
                <span>Delivery date</span>
                <strong>{current.c.end}</strong>
              </div>
              <div className="context-detail">
                <span>Current step</span>
                <strong>{stageLabel[current.p.stage]}</strong>
              </div>
              <Link
                className="btn btn-secondary full-width"
                href={"/campaigns/" + current.c.id}
              >
                Open campaign
                <Icon name="ArrowUpRight" size={14} />
              </Link>
              <div className="demo-chat-actions">
                <span className="eyebrow">PRESENTATION CONTROLS</span>
                <Button
                  variant="ghost"
                  icon="UserRound"
                  onClick={() => {
                    transact((s) => {
                      s.activeCreator = current.creator.id;
                    });
                    router.push("/creator");
                  }}
                >
                  Continue as creator
                </Button>
                <Button
                  variant="ghost"
                  icon="MessageSquare"
                  disabled={
                    !has("outreach") ||
                    current.c.status !== "Active" ||
                    current.p.stage === "declined"
                  }
                  onClick={() => {
                    patchParticipation(
                      current.c.id,
                      current.creator.id,
                      {
                        messages: [
                          ...current.p.messages,
                          {
                            id: uid(),
                            sender: "creator",
                            text: "This sounds lovely! Could you confirm the delivery deadline and what you need from me next?",
                            channel,
                            time: now(),
                          },
                        ],
                      },
                      "outreach",
                    );
                    toast("Sample creator reply added.");
                  }}
                >
                  Simulate creator reply
                </Button>
              </div>
            </aside>
          </>
        ) : (
          <div className="empty">
            <Icon name="MessageSquare" size={32} />
            <h3>A good connection starts with hello.</h3>
            <p>Invite creators from a campaign to begin a conversation.</p>
            <Link href="/campaigns" className="btn btn-primary">
              Go to campaigns
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
export function MediaPreview({
  participation: p,
  creatorId,
  large = false,
}: {
  participation: Participation;
  creatorId: string;
  large?: boolean;
}) {
  const [media, setMedia] = useState<{ url: string; type: string } | null>(
    null,
  );
  useEffect(() => {
    let url = "";
    let alive = true;
    setMedia(null);
    if (p.fileId)
      getFile(p.fileId)
        .then((file) => {
          if (file && alive) {
            url = URL.createObjectURL(file);
            setMedia({ url, type: file.type });
          }
        })
        .catch(() => {});
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [p.fileId]);
  return (
    <div className={`media-preview ${large ? "large" : ""}`}>
      {media?.type.startsWith("video") ? (
        <video src={media.url} controls playsInline />
      ) : (
        <img
          src={media?.url || `/images/creator-${creatorId}.jpg`}
          alt={p.fileName || "Illustrative creator content preview"}
        />
      )}
      <span className="media-label">
        <Icon name="Clapperboard" size={13} />
        {p.fileName || "Sample creator content"}
      </span>
      {!media && (
        <span className="sample-image-label">Illustrative preview</span>
      )}
    </div>
  );
}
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
  const [tab, setTab] = useState("Needs review");
  const [selected, setSelected] = useState("");
  const [checks, setChecks] = useState<ReturnType<typeof reviewScript> | null>(
    null,
  );
  const [feedback, setFeedback] = useState("");
  const [decision, setDecision] = useState<"approve" | "revise" | null>(null);
  const [error, setError] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("all");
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
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("campaign") && p.get("creator"))
      setSelected(p.get("campaign") + ":" + p.get("creator"));
  }, []);
  useEffect(() => {
    setChecks(null);
    setFeedback("");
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
      <div className="tabs">
        <div className="tab-buttons">
          {["Needs review", "In progress", "Approved"].map((t) => (
            <button
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => {
                setTab(t);
                setSelected("");
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <Select
          aria-label="Review campaign filter"
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
        >
          <option value="all">All campaigns</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>
      </div>
      {filtered.length && current ? (
        <div className="review-layout">
          <aside className="review-list panel">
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
          </aside>
          <section className="panel review-content">
            <div className="panel-head">
              <div>
                <span className="card-eyebrow">{current.c.title}</span>
                <h2>
                  {current.creator.name}’s{" "}
                  {scriptMode ? "creative script" : "content"}
                </h2>
                <p>
                  {current.c.deliverable} · {current.c.market}
                </p>
              </div>
              <Badge tone="neutral">Version {current.p.version}</Badge>
            </div>
            {scriptMode ? (
              <div className="script-preview">
                <span className="eyebrow">THE CREATOR’S WORDS</span>
                <pre>
                  {current.p.script ||
                    "The creator is still working on their script."}
                </pre>
              </div>
            ) : (
              <div className="content-media-layout">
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
          </section>
          <aside className="panel review-ai">
            <div className="panel-head">
              <div>
                <span className="eyebrow">A SECOND PAIR OF EYES</span>
                <h3>Before you decide</h3>
              </div>
              <Icon name="Sparkles" size={21} />
            </div>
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
                  <textarea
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
          </aside>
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
            <Link href="/creator" className="btn btn-secondary">
              Open creator view
              <Icon name="ArrowUpRight" size={15} />
            </Link>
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
          <textarea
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
export function Payments() {
  const { campaigns, has, move, log, toast, runAI, busy } = useStore();
  const [filter, setFilter] = useState("All payments");
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState<{ c: Campaign; p: Participation }[]>(
    [],
  );
  const [prepared, setPrepared] = useState(false);
  const rows = campaigns.flatMap((c) =>
    c.participants
      .filter((p) => !["invited", "declined", "contract"].includes(p.stage))
      .map((p) => ({
        c,
        p,
        creator: creators.find((cr) => cr.id === p.creatorId)!,
      })),
  );
  const eligible = rows.filter(
    (r) =>
      r.p.stage === "published" &&
      r.p.paymentDetails &&
      r.p.invoice &&
      r.c.status === "Active",
  );
  const unpaid = rows.filter((r) => r.p.stage !== "paid");
  const paid = rows.filter((r) => r.p.stage === "paid");
  const visible = rows.filter(
    (r) =>
      `${r.creator.name} ${r.c.title}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "All payments" ||
        (filter === "Ready to pay"
          ? r.p.stage === "published" && !!r.p.paymentDetails && !!r.p.invoice
          : filter === "Paid"
            ? r.p.stage === "paid"
            : r.p.stage !== "paid" &&
              !(
                r.p.stage === "published" &&
                r.p.paymentDetails &&
                r.p.invoice
              ))),
  );
  return (
    <>
      <PageHead
        eyebrow="GOOD WORK DESERVES A CLEAR FINISH"
        title="Bring it full circle."
        description="Clear fees. Visible progress. A thoughtful end to every collaboration."
        actions={
          <Button
            variant="secondary"
            icon="Download"
            onClick={() =>
              DownloadCSV(
                "forma-payments.csv",
                ["Creator", "Campaign", "Fee", "Currency", "Status", "Invoice"],
                rows.map((r) => [
                  r.creator.name,
                  r.c.title,
                  r.p.fee,
                  r.c.currency,
                  r.p.stage === "paid"
                    ? "Paid"
                    : r.p.stage === "published"
                      ? "Awaiting payment"
                      : "Awaiting delivery",
                  r.p.invoice || "",
                ]),
              )
            }
          >
            Export payments
          </Button>
        }
      />
      <div className="metrics-grid">
        <Metric
          label="Committed creator fees"
          value={money(rows.reduce((s, r) => s + r.p.fee, 0))}
          sub={`${rows.length} collaborations`}
          icon="Wallet"
        />
        <Metric
          label="Ready for payment"
          value={money(eligible.reduce((s, r) => s + r.p.fee, 0))}
          sub={`${eligible.length} invoices ready`}
          icon="FileCheck2"
        />
        <Metric
          label="Awaiting completion"
          value={money(
            unpaid
              .filter((r) => !eligible.includes(r))
              .reduce((s, r) => s + r.p.fee, 0),
          )}
          sub="Delivery or payment details needed"
          icon="Clock"
        />
        <Metric
          label="Paid to creators"
          value={money(paid.reduce((s, r) => s + r.p.fee, 0))}
          sub={`${paid.length} demo payments completed`}
          icon="CheckCircle2"
        />
      </div>
      <div className="payment-assistant">
        <span className="large-ai-icon">
          <Icon name="Sparkles" size={22} />
        </span>
        <div>
          <h3>A little less admin. A little more peace of mind.</h3>
          <p>
            Let Forma check completed deliveries and prepare eligible payments
            for your review.
          </p>
        </div>
        <AIButton
          disabled={!has("finance")}
          busy={busy === "finance"}
          onClick={() =>
            runAI("finance", () => {
              setPrepared(true);
              log(
                "Finance & payout",
                "Payment batch prepared",
                `${eligible.length} eligible invoices`,
              );
            })
          }
        >
          Prepare payments
        </AIButton>
      </div>
      {prepared && (
        <AIResult
          title={`${eligible.length} payments ready for your review`}
          footnote="Eligibility: approved delivery + invoice + payment details + active campaign. All payouts are simulated."
        >
          <p>
            {eligible.length
              ? `${money(eligible.reduce((s, r) => s + r.p.fee, 0))} can be released across ${eligible.length} creator invoices. Review and approve to update both the brand ledger and creator wallet.`
              : "No eligible invoices yet. Complete a delivery and add payment details in the creator portal."}
          </p>
          {eligible.length > 0 && (
            <Button
              disabled={!has("finance")}
              onClick={() => setConfirm(eligible)}
            >
              Review payment batch
              <Icon name="ArrowRight" size={15} />
            </Button>
          )}
        </AIResult>
      )}
      <div className="tabs">
        {["All payments", "Ready to pay", "Awaiting completion", "Paid"].map(
          (f) => (
            <button
              key={f}
              className={filter === f ? "active" : ""}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ),
        )}
      </div>
      <div className="toolbar">
        <div className="search-box">
          <Icon name="Search" size={16} />
          <input
            aria-label="Search payments"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search creator or campaign…"
          />
        </div>
        <span className="toolbar-end muted">{visible.length} payments</span>
      </div>
      {visible.length ? (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Creator</th>
                <th>Campaign</th>
                <th>Fixed fee</th>
                <th>Invoice</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const ready =
                  r.p.stage === "published" &&
                  !!r.p.paymentDetails &&
                  !!r.p.invoice;
                return (
                  <tr key={r.c.id + r.p.creatorId}>
                    <td>
                      <div className="creator-table-name">
                        <Avatar id={r.creator.id} size={38} />
                        <span>
                          <strong>{r.creator.name}</strong>
                          <small>@{r.creator.handle}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <Link href={"/campaigns/" + r.c.id}>{r.c.title}</Link>
                      <small className="table-sub">{r.c.product}</small>
                    </td>
                    <td className="strong">{money(r.p.fee, r.c.currency)}</td>
                    <td>
                      {r.p.invoice || (
                        <span className="muted">Not submitted</span>
                      )}
                    </td>
                    <td>
                      <Badge
                        tone={
                          r.p.stage === "paid"
                            ? "green"
                            : ready
                              ? "purple"
                              : "amber"
                        }
                        dot
                      >
                        {r.p.stage === "paid"
                          ? "Paid"
                          : ready
                            ? "Ready to pay"
                            : r.p.stage === "published"
                              ? "Needs payment details"
                              : "Awaiting delivery"}
                      </Badge>
                    </td>
                    <td>
                      {ready ? (
                        <Button
                          variant="secondary"
                          disabled={!has("finance") || r.c.status !== "Active"}
                          onClick={() => setConfirm([r])}
                        >
                          Review & pay
                        </Button>
                      ) : r.p.stage === "paid" ? (
                        <span className="paid-date">
                          <Icon name="CheckCheck" size={15} />
                          {new Date(
                            r.p.paymentDate || now(),
                          ).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      ) : (
                        <Icon name="Clock" size={16} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="No payments in this view."
          description="Payments follow the progress of your creator collaborations."
          icon="Wallet"
        />
      )}
      <div className="payment-explainer">
        <Icon name="ShieldCheck" size={20} />
        <div>
          <strong>A clear approval, every time.</strong>
          <p>
            AI prepares. Your authorized finance team approves. Creators see the
            same payment status in their portal.
          </p>
        </div>
        <Badge tone="neutral">Demo ledger</Badge>
      </div>
      <Modal
        open={confirm.length > 0}
        onClose={() => setConfirm([])}
        title="A good collaboration, fairly rewarded."
        description="Review the details before recording the demo payment. No money will be transferred."
      >
        <div className="payment-confirm-list">
          {confirm.map((r) => (
            <div key={r.c.id + r.p.creatorId}>
              <Avatar id={r.p.creatorId} size={42} />
              <div>
                <strong>
                  {creators.find((cr) => cr.id === r.p.creatorId)?.name}
                </strong>
                <span>
                  {r.p.invoice} · {r.p.paymentDetails}
                </span>
              </div>
              <b>{money(r.p.fee, r.c.currency)}</b>
            </div>
          ))}
        </div>
        <div className="payment-confirm-total">
          <span>Total payment</span>
          <strong>{money(confirm.reduce((s, r) => s + r.p.fee, 0))}</strong>
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setConfirm([])}>
            Cancel
          </Button>
          <Button
            disabled={!has("finance")}
            icon="ShieldCheck"
            onClick={() => {
              let count = 0;
              confirm.forEach((r) => {
                if (
                  move(r.c.id, r.p.creatorId, "paid", { paymentDate: now() })
                ) {
                  count++;
                  log(
                    "Finance & payout",
                    "Payout approved",
                    `${r.p.invoice} · ${money(r.p.fee)}`,
                    r.c.id,
                  );
                }
              });
              setConfirm([]);
              setPrepared(false);
              toast(
                `${count} demo payment${count === 1 ? "" : "s"} recorded. Creator wallets updated.`,
              );
            }}
          >
            Approve demo payment
          </Button>
        </div>
      </Modal>
    </>
  );
}
