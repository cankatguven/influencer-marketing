"use client";
import { featureFlags } from "@/config/feature-flags";
import { useQueryState, updateQuery } from "@/hooks/use-navigation-state";
import { Card,Input,TabBar } from "@/components/ui";

import { BrandMark } from "@/components/brand/brand-mark";
import { Avatar,Badge,Button,Empty,Field,Icon } from "@/components/ui";
import { Select } from "@/components/ui/select";
import { creatorDirectory } from "@/features/creators/creator-directory";
import { money,stageLabel,type Campaign } from "@/lib/model";
import { coverImage } from "@/lib/imagery";
import { useStore } from "@/lib/store";
import Link from "next/link";
import { usePathname,useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CreatorTask } from "./creator-task";

const cosnova = featureFlags.cosnovaPresentation;

export function CreatorPortal() {
  const { state, transact, toast } = useStore();
  const creators = state.tenants.flatMap((tenant) => creatorDirectory(tenant)).filter((creator, index, all) => all.findIndex((item) => item.id === creator.id) === index);
  const router = useRouter();
  const path = usePathname();
  const [previewCreator] = useQueryState("as", state.activeCreator, { values: creators.map((c) => c.id) });
  const creator = creators.find((c) => c.id === previewCreator) || creators[0];
  const [tab, setTab] = useQueryState("tab", "Collaborations", { values: ["Collaborations", "My payments", "My profile"] });
  const [selected] = useQueryState("campaign", "");
  const setSelected = (campaign: string) => updateQuery({ campaign: campaign || null, as: creator.id });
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
    if (path !== "/creator") return;
    // Anchor the initial preview too, so Back can restore it after changing people.
    if (!new URLSearchParams(window.location.search).has("as")) {
      updateQuery({ as: creator.id }, "replace");
    }
    if (state.activeCreator !== creator.id) transact((s) => { s.activeCreator = creator.id; });
    if (current && state.activeTenant !== current.tenantId) transact((s) => { s.activeTenant = current.tenantId; });
  }, [path, creator.id, current?.tenantId, state.activeCreator, state.activeTenant, transact]);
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
    <div className="creator-portal min-h-[100vh] bg-canvas">
      <header className="creator-header">
        <Link
          href="/creator"
          className={`brand brand-md creator-brand ${cosnova ? "client-brand" : ""}`}
          aria-label={cosnova ? "Cosnova for creators" : "dubme for creators"}
        >
          <span
            className={cosnova ? "client-mark" : "brand-mark"}
            aria-hidden="true"
          />
          <span className="creator-brand-divider" />
          <small>For creators</small>
        </Link>
        <div className="inline-group">
          <Badge tone="neutral">Demo creator portal</Badge>
          <Select
            value={creator.id}
            aria-label="Preview as creator"
            onChange={(e) => updateQuery({ as: e.target.value, campaign: null })}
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
          <Avatar id={creator.id} name={creator.name} photo={creator.photoUrl ?? undefined} size={35} />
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
          <Card padding="default">
            {!magic ? (
              <>
                <h2>Make yourself at home.</h2>
                <p className="muted">
                  No social account connection. No lengthy forms.
                </p>
                <Field label="Your name">
                  <Input
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="How should we call you?"
                  />
                </Field>
                <Field label="Email">
                  <Input
                    type="email"
                    value={joinEmail}
                    onChange={(e) => setJoinEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </Field>
                <Field label="Social handle (optional)">
                  <Input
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
          </Card>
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
              <TabBar>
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
              </TabBar>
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
                              src={coverImage(brand.theme, c.cover)}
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
                  <Card as="section">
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
                  </Card>
                </>
              ) : (
                <Card
                  as="section"
                  padding="default"
                  className="creator-profile-form"
                >
                  <h2>Just the essentials.</h2>
                  <p className="muted">
                    Your public audience data is already available. Share extra
                    details only when a collaboration needs them.
                  </p>
                  <Field label="Display name">
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </Field>
                  <Field label="Contact email">
                    <Input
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
                </Card>
              )}
            </>
          ) : (
            <>
              <button className="back-link" onClick={() => setSelected("")}>
                <Icon name="ArrowLeft" size={15} />
                All collaborations
              </button>
              <CreatorTask
                key={`${current.id}:${creator.id}`}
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
        <BrandMark href="/creator" size="sm" className="small-brand" />
        <span>A little less admin. A lot more creating.</span>
        <Badge tone="neutral">Presentation mode</Badge>
      </footer>
    </div>
  );
}
