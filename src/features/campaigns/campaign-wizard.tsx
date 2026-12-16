"use client";
import { creatorLocation } from "@/features/creators/creator-location";
import {
ButtonLink,
Card,
CardHeader,
Checkbox,
Input,
Textarea,
} from "@/components/ui";

import {
AIButton,
Avatar,
Badge,
Button,
Empty,
Field,
Icon,
PageHead,
} from "@/components/ui";
import { Select } from "@/components/ui/select";
import { TenantLogo } from "@/components/brand/tenant-logo";
import { OpportunityEvidence } from "@/features/intelligence/opportunity-evidence";
import { creatorDirectory } from "@/features/creators/creator-directory";
import { opportunityBrief } from "@/lib/intelligence";
import {
compact,
money,
uid,
type Campaign,
type MatchDetails,
type Opportunity,
} from "@/lib/model";
import type { CampaignType } from "@/domain/types";
import { useStore } from "@/lib/store";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useFlowNavigation } from "@/hooks/use-flow-navigation";
import { useSessionState } from "@/hooks/use-session-state";
import { brandProductImage } from "@/lib/brand-kits";
import { updateQuery, useQueryState } from "@/hooks/use-navigation-state";
import { matchRecord, WizardCreatorDrawer } from "./campaign-creator-drawer";
import { withSearchLocation } from "./search-location";
import { matchingRequest } from "./creator-matching";
import { FEE_METHOD, FeeField } from "./fee-field";
import { campaignFormats, DEFAULT_COMMISSION, formatOf, validCommission } from "./campaign-formats";
import { CampaignReview } from "./campaign-review";
import { BriefUpload, type UploadedBrief } from "./brief-upload";
import { MatchHighlights } from "./match-highlights";
import { MatchingProgress } from "./matching-progress";
import { useCreatorMatching } from "./use-creator-matching";

export function CampaignWizard() {
  const { tenant, has, updateTenant, transact, runAI, busy, log, toast, state } = useStore();
  const creators = creatorDirectory(tenant);
  const router = useRouter();
  const flow = useFlowNavigation(`campaign:${tenant.id}`, ["essentials", "brief", "creators", "review"]);
  const { key: draftKey } = flow;
  const panel = useRef<HTMLDivElement>(null);
  const changingStep = useRef(false);
  const setStep = (target: number) => {
    changingStep.current = target !== flow.step;
    flow.setStep(target);
  };
  const [initialized, setInitialized] = useSessionState(`${draftKey}:initialized`, false);
  const [title, setTitle] = useSessionState(`${draftKey}:title`, "");
  const [productId, setProductId] = useSessionState(`${draftKey}:productId`, tenant.products[0]?.id || "");
  const [type, setType] = useSessionState<CampaignType>(`${draftKey}:type`, tenant.types[0] || "Fixed");
  const [commission, setCommission] = useSessionState(`${draftKey}:commission`, String(DEFAULT_COMMISSION));
  const performance = type === "Performance";
  const [market, setMarket] = useSessionState(`${draftKey}:market`, tenant.markets[0] || "United Kingdom");
  const [budget, setBudget] = useSessionState(`${draftKey}:budget`, "12000");
  const [start, setStart] = useSessionState(`${draftKey}:start`, "2026-12-01");
  const [end, setEnd] = useSessionState(`${draftKey}:end`, "2026-12-20");
  const [objective, setObjective] = useSessionState(`${draftKey}:objective`, "Awareness");
  const [deliverable, setDeliverable] = useSessionState(`${draftKey}:deliverable`,
    tenant.types[0] === "UGC"
      ? "2 UGC videos · 30 seconds each"
      : "1 Instagram Reel + 2 Stories",
  );
  const [brief, setBrief] = useSessionState(`${draftKey}:brief`, "");
  const [briefFile, setBriefFile] = useSessionState<UploadedBrief | null>(`${draftKey}:briefFile`, null);
  const [sourceOpportunity, setSourceOpportunity] =
    useSessionState<Opportunity | null>(`${draftKey}:sourceOpportunity`, null);
  const [sourceNotice, setSourceNotice] = useSessionState(`${draftKey}:sourceNotice`, "");
  const [selected, setSelected] = useSessionState<string[]>(`${draftKey}:selected`, []);
  const [scored, setScored] = useSessionState<Record<string, { match: MatchDetails; productId: string; market: string }>>(`${draftKey}:scored`, {});
  const [approved, setApproved] = useSessionState(`${draftKey}:approved`, "");
  const [error, setError] = useState("");
  const [profileId, setProfileId] = useQueryState("profile", "");
  const product = tenant.products.find((p) => p.id === productId)!;
  const matching = useCreatorMatching(
    `wizard:${draftKey}`,
    product ? matchingRequest({ title, type, market, currency: "EUR", budget: Number(budget), start, end, brief, objective, deliverable }, tenant, product) : null,
  );
  const rankedIds = matching.result?.creators.map((creator) => creator.id);
  const visibleCreators = rankedIds
    ? [...new Set([...rankedIds, ...selected])].flatMap((id) => creators.find((creator) => creator.id === id) ?? [])
    : [...creators].sort((a, b) => Number(b.country === market) - Number(a.country === market) || b.match - a.match);
  // A new budget or date makes the suggestions outdated, but not the reason a creator was
  // chosen. Their score stays until the product or market changes.
  const matchOf = (id: string): MatchDetails | undefined => {
    const kept = scored[id];
    const current = matching.result?.creators.find((creator) => creator.id === id);
    if (current || kept?.productId !== productId || kept.market !== market) return current;
    const creator = creators.find((item) => item.id === id);
    return creator ? withSearchLocation(kept.match, creator) : kept.match;
  };
  const targetsOf = (id: string) => matching.result?.search?.targets ?? matchOf(id)?.targets;
  useEffect(() => {
    const { creators: ranked, search } = matching.result ?? {};
    const fresh = (ranked ?? []).filter((creator) => selected.includes(creator.id));
    if (!fresh.length) return;
    setScored((before) => ({
      ...before,
      ...Object.fromEntries(
        fresh.map(({ id, fitScore, rank, scores, weights, locationFromSearch }) => [
          id,
          { match: { fitScore, rank, scores, weights, ...(locationFromSearch && { locationFromSearch }), ...(search?.targets && { targets: search.targets }) }, productId, market },
        ]),
      ),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matching.result, selected.join()]);
  const toggleCreator = (id: string) =>
    setSelected(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  const fees = creators
    .filter((c) => selected.includes(c.id))
    .reduce((s, c) => s + c.fee, 0);
  const needsFee = creators.some((c) => selected.includes(c.id) && c.source === "lookup" && c.fee <= 0);
  // The approval covers exactly what was on screen; any later change asks for it again.
  const approval = JSON.stringify([title, productId, type, performance && commission, market, budget, start, end, objective, deliverable, brief, briefFile?.fileId, [...selected].sort(), fees]);
  const accepted = approved === approval;
  const opportunity =
    sourceOpportunity?.productId === productId &&
    sourceOpportunity.market === market
      ? sourceOpportunity
      : undefined;
  function buildBrief(
    featured = product,
    campaignTitle = title,
    targetMarket = market,
    insight = opportunity,
  ) {
    return `CAMPAIGN: ${campaignTitle}\n\nTHE IDEA\nBring ${featured.name} into an honest story that reflects ${tenant.name}. Our objective is ${objective.toLowerCase()} in ${targetMarket}.\n\nPRODUCT FACTS\n${featured.description}${featured.details ? `\n${featured.details}` : ""}\n\n${insight ? opportunityBrief(insight) : "CREATIVE DIRECTION\nOpen with an engaging moment in the first 3 seconds. Show the product in natural light, explain how it fits your routine, and share your personal experience. Keep your own voice."}\n\nDELIVERABLES\n${deliverable}. Submit a script and content draft for brand review before ${end}.\n\nMUST-HAVES\nMention ${featured.name} by name. Include a product close-up and a clear call to discover ${tenant.name}. Place #ad or an appropriate paid-partnership label at the start. Avoid unsupported clinical, environmental or absolute claims.\n\nBRAND CONTEXT\n${tenant.knowledge}\n\nSUCCESS LOOKS LIKE\nRelevant reach, saves and meaningful engagement. Review results after publication; do not promise sales outcomes.`;
  }
  useEffect(() => {
    if (initialized || flow.completed) return;
    setInitialized(true);
    const query = new URLSearchParams(window.location.search);
    const handedOff = (query.get("creators") || "").split(",").filter((id) => creators.some((creator) => creator.id === id));
    if (handedOff.length) setSelected(handedOff);
    const opportunityId = query.get("opportunity");
    const source = state.opportunities?.find(
      (item) => item.id === opportunityId && item.tenantId === tenant.id,
    );
    const featured = tenant.products.find(
      (p) => p.id === (source?.productId || query.get("product")),
    );
    if (opportunityId && (!source || !featured)) {
      setSourceNotice(
        "This opportunity is no longer available in this workspace. Choose a product to start a fresh brief.",
      );
      return;
    }
    if (featured) {
      setProductId(featured.id);
      const campaignTitle =
        featured.name + " · " + (source?.title || "The everyday edit");
      setTitle(campaignTitle);
      if (source) {
        setSourceOpportunity(source);
        setMarket(source.market);
        setBrief(buildBrief(featured, campaignTitle, source.market, source));
      }
    }
    // Initialize a handoff once; subsequent edits belong to the brand.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);
  function resetBriefContext() {
    // An uploaded brief is the brand's own text, not a draft written for the old product.
    if (brief && !briefFile) {
      setBrief("");
      setSourceNotice(
        "Product or market changed. Generate a new brief for this context; the previous draft has been cleared.",
      );
    }
  }
  function detailsValid() {
    if (!title.trim()) {
      setError("Give your campaign a name to continue.");
      return false;
    }
    if (!product) {
      setError("Select a product for this campaign.");
      return false;
    }
    if (!tenant.types.includes(type)) {
      setError("Choose a campaign type enabled for this workspace.");
      return false;
    }
    if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) {
      setError("Set a campaign budget greater than zero.");
      return false;
    }
    if (performance && !validCommission(Number(commission))) {
      setError("Set a commission between 1% and 50%.");
      return false;
    }
    if (!start || !end || end < start) {
      setError("The end date must be on or after the start date.");
      return false;
    }
    setError("");
    return true;
  }
  const maxStep = !title.trim() || !product || !tenant.types.includes(type) || !Number.isFinite(Number(budget)) || Number(budget) <= 0 || !start || !end || end < start || (performance && !validCommission(Number(commission)))
    ? 0 : brief.trim().length < 80 ? 1 : !selected.length || needsFee || fees > Number(budget) ? 2 : 3;
  const step = Math.min(flow.step, maxStep);
  // Each step starts at its top. Scrolling together with the new content, not before it,
  // keeps the previous step from flashing by. Browser Back keeps its own scroll position.
  useLayoutEffect(() => {
    if (!changingStep.current) return;
    changingStep.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const part of panel.current?.children ?? [])
      if (!part.matches(".wizard-actions, dialog")) part.animate({ opacity: [0, 1] }, { duration: 180, easing: "ease-out" });
  }, [step]);
  useEffect(() => {
    if (flow.step > maxStep) updateQuery({ step: ["essentials", "brief", "creators", "review"][maxStep] }, "replace");
  }, [flow.step, maxStep]);
  function next() {
    if (step === 0 && !detailsValid()) return;
    if (step === 1 && brief.trim().length < 80) {
      setError(
        "Add a brief of at least 80 characters, including the product, message and deliverables.",
      );
      return;
    }
    if (step === 2 && (!selected.length || needsFee || fees > Number(budget))) {
      setError(
        !selected.length
          ? "Choose at least one creator."
          : needsFee ? "Enter a suggested fee for each selected creator." : "The estimated creator fees exceed your budget. Remove a creator or increase the budget.",
      );
      return;
    }
    setError("");
    setStep(step + 1);
  }
  function save(draft = false) {
    if (flow.completed || !detailsValid()) return;
    if (
      !draft &&
      (!accepted ||
        !selected.length ||
        needsFee ||
        fees > Number(budget) ||
        brief.length < 80)
    )
      return;
    const id = uid();
    const matches = Object.fromEntries(
      selected.flatMap((creatorId) => {
        const match = matchOf(creatorId);
        const creator = creators.find((item) => item.id === creatorId);
        return match && creator
          ? [[creatorId, matchRecord(match, creator, { market, product, targets: targetsOf(creatorId) })]]
          : [];
      }),
    );
    const c: Campaign = {
      id,
      tenantId: tenant.id,
      title: title.trim(),
      type,
      ...(performance && { commission: Number(commission) }),
      status: draft ? "Draft" : "Active",
      productId,
      product: product.name,
      market,
      currency: "EUR",
      budget: Number(budget),
      start,
      end,
      objective,
      deliverable,
      brief,
      briefFile: briefFile ? { name: briefFile.name, fileId: briefFile.fileId } : undefined,
      opportunity,
      selected,
      ...(Object.keys(matches).length && { matches }),
      participants: [],
      cover: brandProductImage(product.id) ? product.id : "campaign-serum",
      reach: 0,
      engagement: 0,
      briefApproved: !draft,
      shortlistApproved: !draft,
    };
    if (
      !transact((s) => {
        s.campaigns.unshift(c);
      }, "campaigns")
    )
      return;
    log(
      "Brief generation",
      draft ? "Draft saved" : "Brief approved",
      `${title} · ${objective}`,
      id,
    );
    if (!draft) {
      log(
        "Matching & lead generation",
        "Shortlist approved",
        `${selected.length} creators · ${money(fees)} estimated fees`,
        id,
      );
      log(
        "Orchestrator",
        "Budget approved",
        `${money(Number(budget))} campaign budget`,
        id,
      );
    }
    toast(
      draft
        ? "Draft saved. Pick up where you left off."
        : "Campaign created. Your outreach is ready for a personal touch.",
    );
    flow.finish("/campaigns/" + id);
  }
  if (flow.completed) return null;
  if (!has("campaigns"))
    return (
      <Empty
        title="A little help from your team."
        description="Your current role can view campaigns. Switch to an authorized team member to create one."
        icon="Lock"
      />
    );
  if (!tenant.products.length)
    return (
      <Empty
        title="Every campaign starts with a product."
        description="Add your first product and its approved claims to give your campaign and AI assistants the right context."
        icon="Package"
        action={
          <ButtonLink variant="primary" href="/products">
            Add your first product
            <Icon name="ArrowRight" size={16} />
          </ButtonLink>
        }
      />
    );
  return (
    <>
      <Link href="/campaigns" className="back-link">
        <Icon name="ArrowLeft" size={15} />
        Back to campaigns
      </Link>
      <PageHead
        eyebrow="FROM A LITTLE IDEA TO SOMETHING GREAT"
        title="Let’s make it happen."
        description="A clear brief, the right people, and a shared sense of purpose."
        actions={
          <Button
            variant="secondary"
            icon="Bookmark"
            onClick={() => save(true)}
          >
            Save draft
          </Button>
        }
      />
      {sourceNotice && (
        <p className="opportunity-context-notice p-[15px] bg-accent-soft border border-solid border-line rounded-md text-[12px] leading-[1.7]" role="status">
          {sourceNotice}
        </p>
      )}
      {opportunity && (
        <div className="opportunity-handoff">
          <span className="large-ai-icon">
            <Icon name="Sparkles" size={20} />
          </span>
          <div>
            <strong>From insight to your creative brief</strong>
            <p>
              {opportunity.title} · {opportunity.market}. The rationale,
              evidence and creative direction are included in your editable
              draft.
            </p>
          </div>
          <Badge tone="purple">{opportunity.coverage}</Badge>
        </div>
      )}
      <div className="wizard-progress">
        {[
          "The essentials",
          "Your creative brief",
          "The right creators",
          "Ready to go",
        ].map((s, i) => (
          <button
            key={s}
            disabled={i > maxStep}
            className={i === step ? "current" : i < step ? "complete" : ""}
            onClick={() => {
              setStep(i);
              setError("");
            }}
          >
            <span>{i < step ? <Icon name="Check" size={16} /> : i + 1}</span>
            <div>
              <small>STEP 0{i + 1}</small>
              <strong>{s}</strong>
            </div>
            {i < 3 && <Icon name="ChevronRight" size={16} />}
          </button>
        ))}
      </div>
      <div className="wizard-layout">
        <Card as="section" className="wizard-panel" ref={panel}>
          {step === 0 ? (
            <>
              <h2>First, a little context.</h2>
              <p className="muted">
                The foundations for a campaign that feels like your brand.
              </p>
              <Field label="Campaign name">
                <Input
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. The daily rituals edit"
                  maxLength={100}
                />
              </Field>
              <div className="form-grid">
                <Field label="Featured product">
                  <Select
                    value={productId}
                    onChange={(e) => {
                      setProductId(e.target.value);
                      resetBriefContext();
                    }}
                  >
                    {tenant.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Campaign objective">
                  <Select
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                  >
                    <option>Awareness</option>
                    <option>Product launch</option>
                    <option>Community engagement</option>
                    <option>Content library</option>
                    <option>Sales</option>
                  </Select>
                </Field>
              </div>
              <Field label="Campaign format">
                <div className="format-options">
                  {campaignFormats.filter((item) => tenant.types.includes(item.type)).map(({ type: t, icon, title: name, text }) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={type === t}
                      className={type === t ? "selected" : ""}
                      onClick={() => {
                        setType(t);
                        if (t === "Performance") setObjective("Sales");
                        else if (objective === "Sales") setObjective("Awareness");
                        setDeliverable(
                          t === "UGC"
                            ? "2 UGC videos · 30 seconds each"
                            : "1 Instagram Reel + 2 Stories",
                        );
                      }}
                    >
                      <Icon
                        name={icon}
                        size={22}
                      />
                      <span>
                        <strong>
                          {name}
                        </strong>
                        <small>
                          {text}
                        </small>
                      </span>
                      <span className="radio-mark" />
                    </button>
                  ))}
                </div>
              </Field>
              {performance && (
                <Field
                  label="Commission on sales (%)"
                  hint="Creators earn this share of each confirmed sale, on top of the base fee you agree with them."
                >
                  <Input
                    type="number"
                    min="1"
                    max="50"
                    value={commission}
                    onChange={(e) => setCommission(e.target.value)}
                  />
                </Field>
              )}
              <div className="form-grid">
                <Field label="Target market">
                  <Select
                    value={market}
                    onChange={(e) => {
                      setMarket(e.target.value);
                      resetBriefContext();
                    }}
                  >
                    {[
                      ...new Set([
                        ...tenant.markets,
                        "United Kingdom",
                        "Germany",
                        "France",
                        "Türkiye",
                        "United States",
                      ]),
                    ].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Total budget (EUR)">
                  <Input
                    type="number"
                    min="1"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </Field>
                <Field label="Start date">
                  <Input
                    type="date"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </Field>
                <Field label="End date">
                  <Input
                    type="date"
                    value={end}
                    min={start}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Deliverables per creator">
                <Input
                  value={deliverable}
                  onChange={(e) => setDeliverable(e.target.value)}
                  placeholder="1 Reel + 2 Stories"
                />
              </Field>
            </>
          ) : step === 1 ? (
            <>
              <CardHeader compact>
                <div>
                  <h2>A brief with room for creativity.</h2>
                  <p>Upload your own or start with AI, then make it yours.</p>
                </div>
                <AIButton
                  busy={busy === "brief"}
                  onClick={() =>
                    runAI("brief", () => {
                      if (briefFile && brief.trim()) setBriefFile({ ...briefFile, replaced: brief });
                      setBrief(buildBrief());
                    })
                  }
                >
                  Generate brief
                </AIButton>
              </CardHeader>
              {opportunity && (
                <OpportunityEvidence opportunity={opportunity} compact />
              )}
              <BriefUpload
                key={tenant.id}
                file={briefFile}
                brief={brief}
                onFile={setBriefFile}
                onBrief={(text) => {
                  setBrief(text);
                  setError("");
                }}
              />
              <Textarea
                className="brief-editor"
                aria-label="Creative brief"
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="Tell your creators what matters: the idea, product facts, must-haves, deliverables and what success looks like…"
                rows={18}
              />
              <div className="editor-footer">
                <span>{brief.length} characters</span>
                <span>
                  <Icon name="ShieldCheck" size={14} />
                  You approve the direction
                </span>
              </div>
            </>
          ) : step === 2 ? (
            <>
              <CardHeader compact>
                <div>
                  <h2>Good stories need the right voices.</h2>
                  <p>Review the match. Make the final call.</p>
                </div>
                {!matching.busy && (
                  <AIButton
                    busy={false}
                    disabled={matching.disabled}
                    onClick={matching.findMatches}
                  >
                    Find matches
                  </AIButton>
                )}
              </CardHeader>
              {matching.busy && <MatchingProgress product={product} market={market} />}
              {matching.error && <p className="form-error" role="alert">{matching.error}</p>}
              {!matching.busy && <p className="muted">{!rankedIds ? "Open a creator to see their profile and tick the box to select them." : rankedIds.length ? "Suggestions are ranked for this brief. Open a creator to see why they match, tick the box to select them, then check the fee." : "No creators were returned for this brief. Adjust the brief or explore creators manually."}</p>}

              {!matching.busy && visibleCreators.some((c) => c.source === "lookup" && (selected.includes(c.id) || rankedIds?.includes(c.id))) && (
                <p className="fee-method">{FEE_METHOD}{performance && ` Your ${commission}% commission comes on top, so you can offer a lower base fee.`}</p>
              )}
              <div className="wizard-creators flex flex-col gap-[11px]">
                {visibleCreators.map((c) => (
                    <div
                      className={`wizard-creator ${selected.includes(c.id) ? "selected" : ""}`}
                      key={c.id}
                    >
                      <label className="wizard-creator-check">
                        <Checkbox
                          aria-label={`Select ${c.name}`}
                          checked={selected.includes(c.id)}
                          onChange={() => toggleCreator(c.id)}
                        />
                      </label>
                      <Avatar id={c.source === "lookup" ? undefined : c.id} name={c.name} photo={c.photoUrl ?? undefined} size={46} />
                      <div>
                        <strong>
                          <button type="button" className="creator-open" aria-label={`View ${c.name}`} onClick={() => setProfileId(c.id)}>
                            {c.name}
                          </button>
                          {c.source !== "lookup" && <Badge tone="green">{c.match}% fit</Badge>}
                          {matchOf(c.id)?.fitScore != null && <Badge tone="purple">Match score {Math.round(matchOf(c.id)!.fitScore! * 100)}/100</Badge>}
                        </strong>
                        <span>
                          {c.source === "lookup" && `${c.platform} · `}
                          {creatorLocation(c) && `${c.country || creatorLocation(c)} · `}{compact(c.followers)} followers ·{" "}
                          {c.source === "lookup" ? c.lookupEngagement === null ? "Engagement unavailable" : `${c.lookupEngagement}% engagement` : `${c.engagement}% engagement`}
                        </span>
                        {c.source === "lookup" ? (
                          <MatchHighlights match={matchOf(c.id)} creator={c} market={market} product={product} targets={targetsOf(c.id)} />
                        ) : (
                          <small>{`${c.quality}% real audience. ${c.category} storytelling with a personal point of view.`}</small>
                        )}
                      </div>
                      {c.source === "lookup" ? (
                        <FeeField
                          creator={c}
                          currency="EUR"
                          deliverable={deliverable}
                          ugc={type === "UGC"}
                          suggest={selected.includes(c.id) || !!rankedIds?.includes(c.id)}
                        />
                      ) : (
                        <b>{money(c.fee)}</b>
                      )}
                    </div>
                  ))}
              </div>
            </>
          ) : (
            <>
              <Badge tone="green">
                <Icon name="CheckCircle2" size={13} />
                Everything is coming together
              </Badge>
              <h2 className="mt">Ready for your first hello.</h2>
              <p className="muted">
                Everything you are approving, in one place. You’ll personalize
                invitations in your campaign workspace.
              </p>
              <CampaignReview
                facts={[
                  ["Campaign", title],
                  ["Product", product.name],
                  ["Objective", objective],
                  ["Format", formatOf(type).title],
                  ...(performance ? [["Commission", `${commission}% of confirmed sales, on top of the fee`] as [string, string]] : []),
                  ["Market", market],
                  ["Deliverables per creator", deliverable],
                ]}
                deliverable={deliverable}
                start={start}
                end={end}
                brief={brief}
                briefFile={briefFile}
                budget={Number(budget)}
                fees={fees}
                creators={creators.filter((c) => selected.includes(c.id))}
                matchOf={matchOf}
                market={market}
                product={product}
                targetsOf={targetsOf}
                onEdit={(target) => {
                  setError("");
                  setStep(target);
                }}
                onOpenCreator={setProfileId}
              />
              <label className="checkbox-label approval-checkbox">
                <Checkbox
                  checked={accepted}
                  onChange={(e) => setApproved(e.target.checked ? approval : "")}
                />
                <span>
                  I approve this brief, creator shortlist and campaign budget.
                  Invitations will be reviewed before sending.
                </span>
              </label>
            </>
          )}
          {step > 1 && (
            <WizardCreatorDrawer
              creator={visibleCreators.find((creator) => creator.id === profileId) ?? null}
              market={market}
              product={product}
              currency="EUR"
              result={matching.result}
              match={matchOf(profileId)}
              selected={selected.includes(profileId)}
              onSelect={() => toggleCreator(profileId)}
              onClose={() => setProfileId("")}
            />
          )}
          {error && (
            <p className="form-error" role="alert">
              <Icon name="AlertCircle" size={16} />
              {error}
            </p>
          )}
          <div className="wizard-actions">
            <Button
              variant="secondary"
              onClick={() =>
                step ? setStep(step - 1) : router.push("/campaigns")
              }
            >
              {step ? "Back" : "Cancel"}
            </Button>
            <span>Step {step + 1} of 4</span>
            {step < 3 ? (
              <Button onClick={next}>
                {step === 1
                  ? "Approve brief & continue"
                  : step === 2
                    ? "Approve shortlist"
                    : "Continue"}
                <Icon name="ArrowRight" size={16} />
              </Button>
            ) : (
              <Button disabled={!accepted || !!busy} onClick={() => save()}>
                Create campaign
                <Icon name="ArrowUpRight" size={16} />
              </Button>
            )}
          </div>
        </Card>
        <aside className="wizard-aside">
          <div className="aside-brand">
            <TenantLogo tenant={tenant} />
            <div>
              <strong>{tenant.name}</strong>
              <small>Your brand, your story.</small>
            </div>
          </div>
          <div className="aside-note">
            <Icon name="Lightbulb" size={22} />
            <h3>
              A clear direction.
              <br />
              Room to be themselves.
            </h3>
            <p>
              The best collaborations give creators the essentials — and trust
              them with the storytelling.
            </p>
          </div>
          {step < 3 && (
            <div className="wizard-budget">
              <span className="eyebrow">BUDGET AT A GLANCE</span>
              <div>
                <span>Campaign budget</span>
                <strong>{money(Number(budget) || 0)}</strong>
              </div>
              <div>
                <span>Estimated creator fees</span>
                <strong>{money(fees)}</strong>
              </div>
              <div className="progress">
                <span
                  style={{
                    width: `${Math.min(100, (fees / Number(budget)) * 100) || 0}%`,
                    background:
                      fees > Number(budget) ? "var(--danger)" : undefined,
                  }}
                />
              </div>
              <p className={fees > Number(budget) ? "form-error" : "muted"}>
                {money((Number(budget) || 0) - fees)} available
              </p>
            </div>
          )}
          <div className="source-note">
            <Icon name="Lock" size={14} />
            Invitations are sent only after your approval.
          </div>
        </aside>
      </div>
    </>
  );
}
