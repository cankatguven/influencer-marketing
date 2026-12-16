"use client";
import { useSessionState } from "@/hooks/use-session-state";
import { commissionOf } from "./campaign-formats";
import { creatorDirectory } from "@/features/creators/creator-directory";

import { Card,CardHeader,Checkbox,Textarea } from "@/components/ui";

import {
AIButton,
Avatar,
Badge,
Button,
Field,
Icon,
Modal,
} from "@/components/ui";
import {
blankParticipation,
money,
now,
stageLabel,
uid,
type Campaign,
} from "@/lib/model";
import { useStore } from "@/lib/store";
import { useState } from "react";

export function CampaignOutreach({ campaign: c }: { campaign: Campaign }) {
  const { tenant, has, updateCampaign, runAI, busy, log, toast } = useStore();
  const creators = creatorDirectory(tenant);
  const [channel, setChannel] = useSessionState(`outreach:${c.tenantId}:${c.id}:channel`, "Email");
  const [draft, setDraft] = useSessionState(`outreach:${c.tenantId}:${c.id}:draft`, "");
  const [selected, setSelected] = useSessionState(`outreach:${c.tenantId}:${c.id}:selected`,
    c.selected.filter((id) => !c.participants.some((p) => p.creatorId === id)),
  );
  const [preview, setPreview] = useState(false);
  const targets = creators.filter(
    (cr) =>
      selected.includes(cr.id) &&
      !c.participants.some((p) => p.creatorId === cr.id),
  );
  const prospective =
    c.participants
      .filter((p) => p.stage !== "declined")
      .reduce((s, p) => s + p.fee, 0) + targets.reduce((s, p) => s + p.fee, 0);
  const commission = commissionOf(c);
  const feeKind = commission ? "Base fee" : "Fixed fee";
  const allowed =
    has("outreach") &&
    c.status === "Active" &&
    c.briefApproved &&
    c.shortlistApproved;
  function generate() {
    runAI("outreach", () =>
      setDraft(
        `Hi {{first_name}},\n\nYour thoughtful approach to {{category}} feels like a natural fit for ${tenant.name}. We’d love to create something together.\n\nFor “${c.title}”, we’re bringing ${c.product} into an authentic everyday story. We’re looking for ${c.deliverable.toLowerCase()}, with a ${commission ? "base" : "fixed creator"} fee of {{fee}}${commission ? ` plus ${commission}% commission on the sales you bring` : ""}. The campaign runs until ${c.end}.\n\nIf this sounds like your kind of collaboration, your brief and agreement are ready in your personal invitation. No social account connection needed.\n\nWould love to hear what you think!\nAlex · ${tenant.name}\n\nNot the right fit? You can decline the invitation — no follow-ups after you opt out.`,
      ),
    );
  }
  function personalize(cr: (typeof creators)[number]) {
    return draft
      .replaceAll("{{first_name}}", cr.name.split(" ")[0])
      .replaceAll("{{category}}", cr.category.toLowerCase())
      .replaceAll("{{fee}}", cr.fee > 0 ? money(cr.fee, c.currency) : "fee to be agreed");
  }
  function send() {
    if (!allowed || !targets.length || !draft.trim() || prospective > c.budget || targets.some((cr) => cr.source === "lookup" && cr.fee <= 0))
      return;
    const additions = targets.map((cr) => ({
      ...blankParticipation(cr.id, cr.fee),
      messages: [
        {
          id: uid(),
          sender: "brand" as const,
          text: personalize(cr),
          channel,
          time: now(),
        },
      ],
    }));
    updateCampaign(
      c.id,
      { participants: [...c.participants, ...additions] },
      "outreach",
    );
    log(
      "Outreach messaging",
      "Invitations sent",
      `${targets.length} invitations via ${channel}; terms ${c.deliverable}; 30-day organic usage; ${commission ? `base fees and ${commission}% commission` : "fixed fees"} approved.`,
      c.id,
    );
    toast(
      `${targets.length} demo invitation${targets.length > 1 ? "s" : ""} sent. Open Creator view to respond.`,
    );
    setPreview(false);
    setSelected([]);
  }
  return (
    <div className="outreach-layout">
      <Card as="section" padding="default">
        <CardHeader compact>
          <div>
            <h2>A personal first hello.</h2>
            <p>Let AI help with the words. Keep the connection human.</p>
          </div>
          <Badge tone="purple">Outreach assistant</Badge>
        </CardHeader>
        {!allowed && (
          <div className="readonly-banner">
            <Icon name="Info" size={16} />
            {!has("outreach")
              ? "Your role does not include outreach."
              : "Start the campaign and approve the brief and shortlist before sending invitations."}
          </div>
        )}
        <Field label="Reach out via">
          <div className="channel-options">
            {["Email", "WhatsApp", "Instagram DM"].map((ch) => (
              <button
                key={ch}
                className={channel === ch ? "selected" : ""}
                onClick={() => setChannel(ch)}
              >
                <Icon
                  name={
                    ch === "Email"
                      ? "Mail"
                      : ch === "WhatsApp"
                        ? "MessageSquare"
                        : "Instagram"
                  }
                  size={17}
                />
                {ch}
              </button>
            ))}
          </div>
        </Field>
        <div className="inline-group justify-between">
          <label className="field-label" htmlFor="outreach-draft">
            Your message
          </label>
          <AIButton busy={busy === "outreach"} onClick={generate}>
            Draft a personal invitation
          </AIButton>
        </div>
        <Textarea
          id="outreach-draft"
          className="outreach-editor"
          rows={15}
          placeholder="Write a warm invitation, or let dubme help you get started…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <span className="source-note">
          Personalization: {"{{first_name}}"}, {"{{category}}"}, {"{{fee}}"} ·
          Messages remain inside this demo.
        </span>
        <div className="dialog-actions">
          <span className="muted">{targets.length} selected recipients</span>
          <Button
            disabled={
              !allowed ||
              !targets.length ||
              !draft.trim() ||
              prospective > c.budget ||
              targets.some((cr) => cr.source === "lookup" && cr.fee <= 0)
            }
            icon="Eye"
            onClick={() => setPreview(true)}
          >
            Review invitations
          </Button>
        </div>
      </Card>
      <Card as="aside" padding="default">
        <h3>The people on the other side</h3>
        <p className="muted">
          Everyone receives their own brief, agreement and {feeKind.toLowerCase()}.
        </p>
        <div className="recipient-list">
          {creators
            .filter((cr) => c.selected.includes(cr.id))
            .map((cr) => {
              const p = c.participants.find((p) => p.creatorId === cr.id);
              return (
                <label key={cr.id}>
                  <Checkbox
                    checked={selected.includes(cr.id) && !p}
                    disabled={!!p}
                    onChange={() =>
                      setSelected(
                        selected.includes(cr.id)
                          ? selected.filter((id) => id !== cr.id)
                          : [...selected, cr.id],
                      )
                    }
                  />
                  <Avatar id={cr.source === "lookup" ? undefined : cr.id} name={cr.name} photo={cr.photoUrl ?? undefined} size={36} />
                  <span>
                    <strong>{cr.name}</strong>
                    <small>
                      {p ? stageLabel[p.stage] : cr.source === "lookup" && cr.fee <= 0 ? "Suggest a fee in the campaign shortlist" : money(cr.fee) + ` · ${feeKind}`}
                    </small>
                  </span>
                </label>
              );
            })}
        </div>
        <div className="terms-summary">
          <Icon name="FileCheck2" size={20} />
          <h4>Clear terms from the start.</h4>
          <p>
            {c.deliverable}
            <br />
            30-day organic usage rights
            <br />1 revision round included
            <br />
            Payment after approved delivery
            {commission && (
              <>
                <br />
                {commission}% commission on confirmed sales
              </>
            )}
          </p>
        </div>
        <div className="budget-total">
          <span>Fees after invitations</span>
          <strong>
            {money(prospective)} / {money(c.budget)}
          </strong>
        </div>
        {prospective > c.budget && (
          <p className="form-error">
            The selected fees exceed your campaign budget.
          </p>
        )}
      </Card>
      <Modal
        open={preview}
        onClose={() => setPreview(false)}
        title="A final look before the first hello."
        description={`${channel} · ${targets.length} personalized demo invitations. Confirming also approves the proposed scope and ${commission ? `base fees, with ${commission}% commission` : "fixed fees"}.`}
        wide
      >
        <div className="invitation-previews">
          {targets.map((cr) => (
            <div key={cr.id}>
              <div className="inline-group">
                <Avatar id={cr.source === "lookup" ? undefined : cr.id} name={cr.name} photo={cr.photoUrl ?? undefined} size={36} />
                <strong>{cr.name}</strong>
                <Badge tone="neutral">{cr.fee > 0 ? `${money(cr.fee)}${commission ? ` + ${commission}%` : ""}` : "Fee TBD"}</Badge>
              </div>
              <pre>{personalize(cr)}</pre>
            </div>
          ))}
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setPreview(false)}>
            Keep editing
          </Button>
          <Button disabled={!allowed || targets.some((cr) => cr.source === "lookup" && cr.fee <= 0)} icon="Send" onClick={send}>
            Approve terms & send {targets.length} invitations
          </Button>
        </div>
      </Modal>
    </div>
  );
}
