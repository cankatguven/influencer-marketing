"use client";
import { creatorLocation } from "@/features/creators/creator-location";
import { useQueryState } from "@/hooks/use-navigation-state";
import { useSessionState } from "@/hooks/use-session-state";

import {
ButtonLink,
Card,
CardHeader,
Input,
TabBar,
Textarea,
} from "@/components/ui";

import { DownloadCSV } from "@/lib/download";

import {
AIResult,
Avatar,
Badge,
Button,
Empty,
Field,
Icon,
Metric,
Modal,
} from "@/components/ui";
import { Select } from "@/components/ui/select";
import { OpportunityEvidence } from "@/features/intelligence/opportunity-evidence";
import { creatorDirectory } from "@/features/creators/creator-directory";
import {
compact,
money,
stageLabel,
type Campaign,
} from "@/lib/model";
import { useImagery } from "@/lib/imagery";
import { useStore } from "@/lib/store";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BriefDocument } from "./brief-document";
import { CampaignOutreach } from "./campaign-outreach";
import { PublicCampaign } from "./public-campaign";
import { MatchHighlights } from "./match-highlights";
import { CampaignCreatorDrawer, feeLabel } from "./campaign-creator-drawer";
import { commissionOf, formatOf } from "./campaign-formats";
import { withSearchLocation } from "./search-location";
import { CampaignWhy } from "./campaign-why";
import { FEE_METHOD, FeeField } from "./fee-field";
import { CampaignCreatorSuggestions } from "./campaign-creator-suggestions";

export function CampaignDetail({ id }: { id: string }) {
  const { campaigns, tenant, has, updateTenant, updateCampaign, log, toast } = useStore();
  const creators = creatorDirectory(tenant);
  const imagery = useImagery();
  const c = campaigns.find((c) => c.id === id);
  const [tab, setTab] = useQueryState("tab", "Overview", { values: ["Overview", "Brief", "Creators", "Outreach", "Content", "Results"] });
  const [profileId, setProfileId] = useQueryState("profile", "");
  const [edit, setEdit] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBudget, setEditBudget] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [brief, setBrief] = useSessionState(`brief:${tenant.id}:${id}`, c?.brief || "");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const decisionLog = useStoreDecisionLog(id);
  useEffect(() => {
    if (c) {
      setEditTitle(c.title);
      setEditBudget(String(c.budget));
      setEditEnd(c.end);
    }
  }, [c?.id]);
  if (!c)
    return (
      <Empty
        title="This campaign isn’t in your workspace."
        description="Switch to its brand workspace, or return to your campaigns."
        icon="Megaphone"
        action={
          <ButtonLink variant="primary" href="/campaigns">
            View campaigns
          </ButtonLink>
        }
      />
    );
  if (c.publicInfo) return <PublicCampaign campaign={c} info={c.publicInfo} />;
  const active = c.status === "Active";
  const finished = c.participants.filter((p) =>
    ["published", "paid"].includes(p.stage),
  ).length;
  const selectedCreators = creators.filter((cr) => c.selected.includes(cr.id));
  const committed = c.participants
    .filter((p) => p.stage !== "declined")
    .reduce((s, p) => s + p.fee, 0);
  const canComplete =
    c.participants.length > 0 &&
    c.participants.every((p) => ["paid", "declined"].includes(p.stage));
  return (
    <>
      <Link href="/campaigns" className="back-link">
        <Icon name="ArrowLeft" size={15} />
        All campaigns
      </Link>
      <div className="campaign-detail-head">
        <div className="campaign-detail-image">
          <img src={imagery.cover(c.cover)} alt={c.product} />
        </div>
        <div>
          <div className="inline-group">
            <span className="eyebrow">{c.product}</span>
            <Badge
              tone={
                active ? "green" : c.status === "Paused" ? "amber" : "neutral"
              }
              dot
            >
              {c.status}
            </Badge>
          </div>
          <h1>{c.title}</h1>
          <div className="detail-meta">
            <span>
              <Icon name={formatOf(c.type).icon} size={14} />
              {c.type} campaign
              {commissionOf(c) && ` · ${commissionOf(c)}% commission`}
            </span>
            <span>
              <Icon name="MapPin" size={14} />
              {c.market}
            </span>
            <span>
              <Icon name="CalendarDays" size={14} />
              {new Date(c.start).toLocaleDateString("en-GB", {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              })}{" "}
              –{" "}
              {new Date(c.end).toLocaleDateString("en-GB", {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              })}
            </span>
            <span>
              <Icon name="Wallet" size={14} />
              {money(c.budget, c.currency)}
            </span>
          </div>
        </div>
        <div className="detail-head-actions">
          {has("campaigns") && (
            <>
              <Button
                variant="secondary"
                icon="Settings"
                onClick={() => setEdit(true)}
              >
                Edit
              </Button>
              <Select
                aria-label="Campaign actions"
                value=""
                onChange={(e) => {
                  if (e.target.value) setConfirm(e.target.value);
                }}
              >
                <option value="">Actions</option>
                {c.status === "Active" && (
                  <option value="Paused">Pause campaign</option>
                )}
                {c.status === "Paused" && (
                  <option value="Active">Resume campaign</option>
                )}
                {c.status === "Draft" &&
                  c.briefApproved &&
                  c.shortlistApproved && (
                    <option value="Active">Start campaign</option>
                  )}
                {c.status === "Archived" ? (
                  <option value="Paused">Unarchive campaign</option>
                ) : (
                  <option value="Archived">Archive campaign</option>
                )}
                {canComplete && c.status !== "Completed" && (
                  <option value="Completed">Complete campaign</option>
                )}
              </Select>
            </>
          )}
        </div>
      </div>
      {!active && (
        <div className="readonly-banner">
          <Icon name={c.status === "Paused" ? "Pause" : "Info"} size={16} />
          {c.status === "Draft"
            ? "Approve the brief and shortlist, then use Actions to start this campaign."
            : `This campaign is ${c.status.toLowerCase()}. Collaboration actions are paused.`}
        </div>
      )}
      <div className="campaign-journey">
        {[
          {
            label: "Brief",
            sub: c.briefApproved
              ? "Direction approved"
              : "Needs your direction",
            icon: "FileText",
            done: c.briefApproved,
            tab: "Brief",
          },
          {
            label: "Recruit",
            sub: c.shortlistApproved
              ? "Shortlist approved"
              : "Find your people",
            icon: "UsersRound",
            done: c.shortlistApproved,
            tab: "Creators",
          },
          {
            label: "Agree",
            sub: c.participants.some((p) => p.signedName)
              ? "Agreements in motion"
              : "Say your first hello",
            icon: "FileCheck2",
            done: c.participants.some((p) => p.signedName),
            tab: "Outreach",
          },
          {
            label: "Produce",
            sub: `${finished} of ${c.participants.length} delivered`,
            icon: "Clapperboard",
            done: finished > 0,
            tab: "Content",
          },
          {
            label: "Report & pay",
            sub: c.participants.some((p) => p.stage === "paid")
              ? "Payments in motion"
              : "Bring it full circle",
            icon: "ChartNoAxesCombined",
            done: c.participants.some((p) => p.stage === "paid"),
            tab: "Results",
          },
        ].map((s, i) => (
          <button
            key={s.label}
            onClick={() => setTab(s.tab)}
            className={s.done ? "done" : ""}
          >
            <span className="journey-icon">
              <Icon name={s.done ? "Check" : s.icon} size={19} />
            </span>
            <div>
              <strong>{s.label}</strong>
              <small>{s.sub}</small>
            </div>
            {i < 4 && <Icon name="ChevronRight" size={15} />}
          </button>
        ))}
      </div>
      <TabBar>
        {[
          "Overview",
          "Brief",
          "Creators",
          "Outreach",
          "Content",
          "Results",
        ].map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
            {t === "Creators" && <span>{c.selected.length}</span>}
          </button>
        ))}
      </TabBar>
      {tab === "Overview" ? (
        <>
          <div className="metrics-grid">
            <Metric
              label="Creators invited"
              value={String(c.participants.length).padStart(2, "0")}
              sub={`${c.selected.length} on your shortlist`}
              icon="UsersRound"
            />
            <Metric
              label="Deliverables ready"
              value={String(finished).padStart(2, "0")}
              sub={`Across ${c.participants.length} collaborations`}
              icon="Clapperboard"
            />
            <Metric
              label="Committed budget"
              value={money(committed)}
              sub={`${money(c.budget - committed)} available`}
              icon="Wallet"
            />
            <Metric
              label="Campaign reach"
              value={compact(c.reach)}
              sub={
                c.reach ? "Illustrative tracked reach" : "Awaiting publication"
              }
              icon="Globe"
            />
          </div>
          <div className="two-columns">
            <Card as="section">
              <CardHeader>
                <div>
                  <h3>The people making it happen</h3>
                  <p>A little clarity on everyone’s next step.</p>
                </div>
                <button
                  className="text-link"
                  onClick={() => setTab("Creators")}
                >
                  View all
                  <Icon name="ArrowRight" size={14} />
                </button>
              </CardHeader>
              {c.participants.length ? (
                c.participants.map((p) => (
                  <div className="participant-row" key={p.creatorId}>
                    <Avatar id={p.creatorId} size={42} />
                    <div>
                      <strong>
                        <button
                          type="button"
                          className="creator-open"
                          onClick={() => setProfileId(p.creatorId)}
                        >
                          {creators.find((cr) => cr.id === p.creatorId)?.name}
                        </button>
                      </strong>
                      <span>{c.deliverable}</span>
                    </div>
                    <Badge
                      tone={
                        p.stage === "paid" || p.stage === "published"
                          ? "green"
                          : p.stage.endsWith("_review")
                            ? "amber"
                            : "neutral"
                      }
                    >
                      {stageLabel[p.stage]}
                    </Badge>
                  </div>
                ))
              ) : (
                <Empty
                  icon="Send"
                  title="Your first hello is waiting."
                  description="Approve your shortlist, personalize the outreach and invite your creators."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => setTab("Outreach")}
                    >
                      Prepare outreach
                      <Icon name="ArrowRight" size={15} />
                    </Button>
                  }
                />
              )}
            </Card>
            <Card as="section">
              <CardHeader>
                <div>
                  <h3>The story so far</h3>
                  <p>Your campaign’s decisions, all connected.</p>
                </div>
                <Icon name="Clock" size={18} />
              </CardHeader>
              <div className="decision-list">
                {decisionLog.slice(0, 5).map((d) => (
                  <div key={d.id}>
                    <span className="timeline-dot">
                      <Icon name="Check" size={12} />
                    </span>
                    <div>
                      <strong>{d.action}</strong>
                      <p>{d.reason}</p>
                      <span>{d.agent}</span>
                    </div>
                  </div>
                ))}
                {!decisionLog.length && (
                  <p className="muted">Your next decision begins the story.</p>
                )}
              </div>
            </Card>
          </div>
        </>
      ) : tab === "Brief" ? (
        <>
        <BriefDocument campaign={c} />
        <Card as="section" padding="default" className="brief-text-card">
          <CardHeader compact>
            <div>
              <h2>The creative direction</h2>
              <p>
                The key points your creators see. Give them a clear purpose, and
                space to be themselves.
              </p>
            </div>
            <Badge tone={c.briefApproved ? "green" : "amber"}>
              {c.briefApproved ? "Approved brief" : "Awaiting approval"}
            </Badge>
          </CardHeader>
          {c.opportunity && (
            <OpportunityEvidence opportunity={c.opportunity} compact />
          )}
          <Textarea
            className="brief-editor"
            rows={15}
            aria-label="Campaign brief"
            value={brief}
            readOnly={!has("campaigns")}
            onChange={(e) => setBrief(e.target.value)}
          />
          <div className="dialog-actions">
            <span className="muted">
              {c.deliverable} · {c.objective}
            </span>
            <Button
              disabled={!has("campaigns") || brief.trim().length < 80}
              icon="Check"
              onClick={() => {
                updateCampaign(c.id, { brief, briefApproved: true });
                log(
                  "Brief generation",
                  "Brief approved",
                  "Brand reviewed the creative direction.",
                  c.id,
                );
                toast("Creative direction approved.");
              }}
            >
              Save & approve brief
            </Button>
          </div>
        </Card>
        </>
      ) : tab === "Creators" ? (
        <Card as="section">
          <CardHeader>
            <div>
              <h3>A shortlist with purpose</h3>
              <p>
                {selectedCreators.length} creators ·{" "}
                {selectedCreators.some((cr) => cr.source === "lookup" && cr.fee <= 0) ? "Some fees not set yet" : `${money(selectedCreators.reduce((s, cr) => s + cr.fee, 0))} estimated fees`}
              </p>
            </div>
            <div className="inline-group">
              <ButtonLink variant="secondary" href="/creators">
                <Icon name="Plus" size={15} />
                Find creators
              </ButtonLink>
              <Button
                disabled={
                  !has("campaigns") ||
                  !selectedCreators.length ||
                  selectedCreators.some((cr) => cr.source === "lookup" && cr.fee <= 0) ||
                  selectedCreators.reduce((s, cr) => s + cr.fee, 0) > c.budget
                }
                icon={c.shortlistApproved ? "Check" : "ShieldCheck"}
                onClick={() => {
                  updateCampaign(c.id, { shortlistApproved: true });
                  log(
                    "Matching & lead generation",
                    "Shortlist approved",
                    `${selectedCreators.length} creators approved`,
                    c.id,
                  );
                  toast("Shortlist approved. Prepare your invitations.");
                  setTab("Outreach");
                }}
              >
                {c.shortlistApproved
                  ? "Continue to outreach"
                  : "Approve shortlist"}
              </Button>
            </div>
          </CardHeader>
          <CampaignCreatorSuggestions
            campaign={c}
            product={tenant.products.find((product) => product.id === c.productId)}
            onOpen={setProfileId}
          />
          {selectedCreators.some((cr) => cr.source === "lookup" && !c.participants.some((p) => p.creatorId === cr.id)) && (
            <p className="fee-method">{FEE_METHOD}</p>
          )}
          {selectedCreators.map((cr) => {
            const kept = c.matches?.[cr.id];
            const match = kept && withSearchLocation(kept, cr);
            return (
            <div className="shortlist-row" key={cr.id}>
              <Avatar id={cr.source === "lookup" ? undefined : cr.id} name={cr.name} photo={cr.photoUrl ?? undefined} size={50} />
              <div>
                <strong>
                  <button
                    type="button"
                    className="creator-open"
                    aria-label={`View ${cr.name}`}
                    onClick={() => setProfileId(cr.id)}
                  >
                    {cr.name}
                  </button>
                  {match?.fitScore != null && (
                    <Badge tone="purple">
                      Match score {Math.round(match.fitScore * 100)}/100
                    </Badge>
                  )}
                  {cr.source !== "lookup" && <Badge tone="green">{cr.match}% fit</Badge>}
                </strong>
                <p>
                  {cr.source === "lookup" ? `${[cr.platform, creatorLocation(cr)].filter(Boolean).join(" · ")} · ${cr.lookupEngagement === null ? "Engagement unavailable" : `${cr.lookupEngagement}% engagement`}` : `${cr.audience}% local audience · ${cr.engagement}% engagement · ${cr.quality}% authentic followers`}
                </p>
                {cr.source === "lookup" ? (
                  <MatchHighlights match={match} creator={cr} market={c.market} product={tenant.products.find((product) => product.id === c.productId)} />
                ) : (
                  <span>{cr.category} storytelling that aligns with a real-life product routine.</span>
                )}
              </div>
              {cr.source === "lookup" ? (
                <FeeField
                  creator={cr}
                  label={feeLabel(c.participants.find((p) => p.creatorId === cr.id)?.stage)}
                  currency={c.currency}
                  deliverable={c.deliverable}
                  ugc={c.type === "UGC"}
                  suggest={!c.participants.some((p) => p.creatorId === cr.id)}
                  fill={!c.shortlistApproved}
                />
              ) : (
                <strong>{money(cr.fee)}</strong>
              )}
              {!c.participants.some((p) => p.creatorId === cr.id) &&
                has("campaigns") && (
                  <button
                    className="icon-btn"
                    aria-label={`Remove ${cr.name} from campaign shortlist`}
                    onClick={() => {
                      updateCampaign(c.id, {
                        selected: c.selected.filter((v) => v !== cr.id),
                        shortlistApproved: false,
                      });
                      log(
                        "Matching & lead generation",
                        "Creator removed from shortlist",
                        cr.name,
                        c.id,
                      );
                    }}
                  >
                    <Icon name="X" size={16} />
                  </button>
                )}
            </div>
            );
          })}
          {!selectedCreators.length && (
            <Empty
              title="The right people are out there."
              description="Find your first creator and add them to this campaign."
              icon="UsersRound"
            />
          )}
        </Card>
      ) : tab === "Outreach" ? (
        <CampaignOutreach campaign={c} />
      ) : tab === "Content" ? (
        <Card as="section">
          <CardHeader>
            <div>
              <h3>Ideas becoming something real</h3>
              <p>
                Scripts, drafts and final deliverables, from the same
                conversation.
              </p>
            </div>
            <ButtonLink variant="secondary" href="/content">
              Open review inbox
              <Icon name="ArrowUpRight" size={16} />
            </ButtonLink>
          </CardHeader>
          {c.participants
            .filter(
              (p) => !["invited", "declined", "contract"].includes(p.stage),
            )
            .map((p) => (
              <div className="participant-row" key={p.creatorId}>
                <Avatar id={p.creatorId} size={42} />
                <div>
                  <strong>
                    {creators.find((cr) => cr.id === p.creatorId)?.name}
                  </strong>
                  <span>
                    Version {p.version} · {p.fileName || "Campaign script"}
                  </span>
                </div>
                <Badge tone={p.stage.endsWith("_review") ? "amber" : "neutral"}>
                  {stageLabel[p.stage]}
                </Badge>
                {p.stage.endsWith("_review") && (
                  <Link
                    href={`/content?campaign=${c.id}&creator=${p.creatorId}`}
                    className="text-link"
                  >
                    Review
                    <Icon name="ArrowRight" size={14} />
                  </Link>
                )}
                {p.publishedUrl && (
                  <a
                    href={p.publishedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-link"
                  >
                    Published post
                    <Icon name="ExternalLink" size={14} />
                  </a>
                )}
              </div>
            ))}
          {!c.participants.some(
            (p) => !["invited", "declined", "contract"].includes(p.stage),
          ) && (
            <Empty
              title="Creativity is on its way."
              description="Content appears here after a creator accepts your invitation and signs the agreement."
              icon="Clapperboard"
            />
          )}
        </Card>
      ) : (
        <>
          <div className="metrics-grid">
            <Metric
              label="Tracked reach"
              value={compact(c.reach)}
              icon="Globe"
              sub="Illustrative post metrics"
            />
            <Metric
              label="Engagement"
              value={c.engagement + "%"}
              icon="Heart"
              sub="Average across published posts"
            />
            <Metric
              label="Content delivered"
              value={String(finished)}
              icon="Clapperboard"
              sub={
                c.type === "UGC"
                  ? "Approved UGC assets"
                  : "Published creator collaborations"
              }
            />
            <Metric
              label="Creator payments"
              value={money(
                c.participants
                  .filter((p) => p.stage === "paid")
                  .reduce((s, p) => s + p.fee, 0),
              )}
              icon="Wallet"
              sub={`${c.participants.filter((p) => p.stage === "paid").length} payments completed`}
            />
          </div>
          <Card as="section" padding="default">
            <CardHeader compact>
              <div>
                <h3>Every result has a reason.</h3>
                <p>
                  Connect the content, creator and product behind the numbers.
                </p>
              </div>
              <Button
                variant="secondary"
                icon="Download"
                onClick={() =>
                  DownloadCSV(
                    `${c.id}-report.csv`,
                    [
                      "Campaign",
                      "Product",
                      "Market",
                      "Creator",
                      "Stage",
                      "Fee",
                      "Published URL",
                    ],
                    c.participants.map((p) => [
                      c.title,
                      c.product,
                      c.market,
                      creators.find((cr) => cr.id === p.creatorId)?.name || "",
                      stageLabel[p.stage],
                      p.fee,
                      p.publishedUrl || "",
                    ]),
                  )
                }
              >
                Export report
              </Button>
            </CardHeader>
            {commissionOf(c) && (
              <div className="demo-note">
                <Icon name="TrendingUp" size={18} />
                <p>
                  Creators earn {commissionOf(c)}% of confirmed sales, on top of their base fee. Shop sales are not
                  connected in this demo, so no sales figures are shown.
                </p>
              </div>
            )}
            <AIResult title="A stronger starting point for the next campaign">
              <p>
                {finished
                  ? `${finished} collaboration${finished > 1 ? "s have" : " has"} delivered for ${c.product} in ${c.market}. Compare audience relevance and content format before reallocating the remaining ${money(c.budget - committed)}. The sample results describe engagement; they do not establish sales impact.`
                  : "The first results will appear once creators deliver their content. Product and market tags already connect each collaboration to this campaign."}
              </p>
              <div className="inline-group">
                <Link href="/payments" className="text-link">
                  Review payments
                  <Icon name="ArrowUpRight" size={15} />
                </Link>
              </div>
            </AIResult>
          </Card>
          <CampaignWhy campaign={c} />
        </>
      )}
      <CampaignCreatorDrawer
        campaign={c}
        product={tenant.products.find((product) => product.id === c.productId)}
        creatorId={profileId}
        onClose={() => setProfileId("")}
      />
      <Modal
        open={edit}
        onClose={() => setEdit(false)}
        title="A little refinement"
      >
        <Field label="Campaign name">
          <Input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
        </Field>
        <div className="form-grid">
          <Field label="Budget (EUR)">
            <Input
              type="number"
              value={editBudget}
              onChange={(e) => setEditBudget(e.target.value)}
              min={committed}
            />
          </Field>
          <Field label="End date">
            <Input
              type="date"
              min={c.start}
              value={editEnd}
              onChange={(e) => setEditEnd(e.target.value)}
            />
          </Field>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setEdit(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (
                !editTitle.trim() ||
                !Number.isFinite(Number(editBudget)) ||
                Number(editBudget) < Math.max(1, committed) ||
                !editEnd ||
                editEnd < c.start
              ) {
                setError(
                  "Enter a name, a budget above committed fees, and a valid end date.",
                );
                return;
              }
              updateCampaign(c.id, {
                title: editTitle.trim(),
                budget: Number(editBudget),
                end: editEnd,
              });
              log(
                "Orchestrator",
                "Campaign updated",
                `Budget approved: ${money(Number(editBudget))}`,
                c.id,
              );
              setEdit(false);
              setError("");
              toast("Campaign updated.");
            }}
          >
            Save changes
          </Button>
        </div>
      </Modal>
      <Modal
        open={!!confirm}
        onClose={() => setConfirm("")}
        title={`${confirm === "Active" ? "Resume" : confirm === "Paused" ? "Pause" : confirm === "Archived" ? "Archive" : "Complete"} this campaign?`}
        description={
          confirm === "Archived"
            ? "The campaign and its history will remain available under Archived. Creator actions will pause."
            : confirm === "Completed"
              ? "All participating creators have completed their work and received payment."
              : "This updates the campaign for your team and its creators."
        }
      >
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setConfirm("")}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              updateCampaign(c.id, { status: confirm as Campaign["status"] });
              log(
                "Orchestrator",
                "Campaign " + confirm.toLowerCase(),
                c.title,
                c.id,
              );
              setConfirm("");
              toast("Campaign status updated.");
            }}
          >
            Confirm
          </Button>
        </div>
      </Modal>
    </>
  );
}
function useStoreDecisionLog(id: string) {
  const { state } = useStore();
  return state.decisions.filter(
    (d) => d.campaignId === id && d.tenantId === state.activeTenant,
  );
}
