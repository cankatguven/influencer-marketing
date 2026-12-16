"use client";
import { creatorLocation } from "@/features/creators/creator-location";
import { useQueryState, useConversationSelection } from "@/hooks/use-navigation-state";
import { useSessionState } from "@/hooks/use-session-state";

import { ButtonLink,Input,Textarea } from "@/components/ui";

import {
AIButton,
Avatar,
Badge,
Button,
Empty,
Icon,
PageHead,
} from "@/components/ui";
import { Select } from "@/components/ui/select";
import { creatorDirectory } from "@/features/creators/creator-directory";
import { useImagery } from "@/lib/imagery";
import { money,now,stageLabel,uid } from "@/lib/model";
import { earnings } from "@/features/campaigns/campaign-formats";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";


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
  const creators = creatorDirectory(tenant);
  const imagery = useImagery();
  const router = useRouter();
  const [search, setSearch] = useQueryState("q", "", { mode: "replace" });
  const [filter, setFilter] = useQueryState("filter", "all");
  const [selected, setSelected] = useConversationSelection();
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
  const [draft, setDraft] = useSessionState(`message:${tenant.id}:${current?.key}:text`, "");
  const [channel, setChannel] = useSessionState(`message:${tenant.id}:${current?.key}:channel`, "Email");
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
              <Input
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
              {campaigns.filter((c) => !c.publicInfo).map((c) => (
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
                    {[
                      `@${current.creator.handle}`,
                      current.creator.country || creatorLocation(current.creator),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
                <Badge tone="green">{stageLabel[current.p.stage]}</Badge>
              </div>
              <div className="chat-messages">
                <div className="chat-start text-[10px] text-text flex items-center justify-center gap-[6px] mt-0 mx-0 mb-[27px]">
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
                            ? `Hi ${current.creator.name.split(" ")[0]}! Your agreed fee is ${earnings(current.c, current.p)} for ${current.c.deliverable}. Payment is approved after delivery, once your invoice and payment details are ready. Everything is included in your agreement.`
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
                <Textarea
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
                src={imagery.cover(current.c.cover)}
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
              <ButtonLink
                variant="secondary"
                className="full-width"
                href={"/campaigns/" + current.c.id}
              >
                Open campaign
                <Icon name="ArrowUpRight" size={14} />
              </ButtonLink>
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
            <ButtonLink variant="primary" href="/campaigns">
              Go to campaigns
            </ButtonLink>
          </div>
        )}
      </div>
    </>
  );
}
