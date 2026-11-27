"use client";
import { Select } from "./select";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import {
  creators,
  money,
  compact,
  uid,
  now,
  blankParticipation,
  stageLabel,
  type Campaign,
  type Opportunity,
} from "@/lib/model";
import {
  Icon,
  Button,
  Badge,
  Avatar,
  AvatarStack,
  PageHead,
  Modal,
  Field,
  AIButton,
  AIResult,
  Empty,
  Metric,
  DownloadCSV,
} from "./ui";
import { opportunityBrief } from "@/lib/intelligence";
import { OpportunityEvidence } from "./opportunity-evidence";
export function Campaigns() {
  const { campaigns, has } = useStore();
  const [filter, setFilter] = useState("All campaigns");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("All types");
  const results = campaigns.filter(
    (c) =>
      (filter === "All campaigns"
        ? c.status !== "Archived"
        : c.status === filter) &&
      c.title.toLowerCase().includes(search.toLowerCase()) &&
      (type === "All types" || c.type === type),
  );
  return (
    <>
      <PageHead
        eyebrow="IDEAS, MEET MOMENTUM"
        title="Every campaign has a story."
        description="Keep your people, ideas and next steps in one thoughtful place."
        actions={
          has("campaigns") && (
            <Link href="/campaigns/new" className="btn btn-primary">
              <Icon name="Plus" size={16} />
              Create campaign
            </Link>
          )
        }
      />
      <div className="campaign-summary">
        <div>
          <span className="small-icon mint">
            <Icon name="Megaphone" />
          </span>
          <strong>
            {campaigns.filter((c) => c.status === "Active").length}
          </strong>
          <span>In motion</span>
        </div>
        <div>
          <span className="small-icon lavender">
            <Icon name="FileText" />
          </span>
          <strong>
            {campaigns.filter((c) => c.status === "Draft").length}
          </strong>
          <span>Taking shape</span>
        </div>
        <div>
          <span className="small-icon peach">
            <Icon name="CheckCircle2" />
          </span>
          <strong>
            {campaigns.filter((c) => c.status === "Completed").length}
          </strong>
          <span>Made it happen</span>
        </div>
        <div>
          <span className="small-icon stone">
            <Icon name="Wallet" />
          </span>
          <strong>
            {money(
              campaigns
                .filter((c) => c.status === "Active")
                .reduce((s, c) => s + c.budget, 0),
            )}
          </strong>
          <span>Active budget</span>
        </div>
      </div>
      <div className="tabs">
        {[
          "All campaigns",
          "Active",
          "Draft",
          "Paused",
          "Completed",
          "Archived",
        ].map((f) => (
          <button
            key={f}
            className={filter === f ? "active" : ""}
            onClick={() => setFilter(f)}
          >
            {f}
            <span>
              {
                campaigns.filter((c) =>
                  f === "All campaigns"
                    ? c.status !== "Archived"
                    : c.status === f,
                ).length
              }
            </span>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="search-box">
          <Icon name="Search" size={16} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a campaign…"
            aria-label="Search campaigns"
          />
        </div>
        <Select
          aria-label="Campaign type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option>All types</option>
          <option>Fixed</option>
          <option>UGC</option>
        </Select>
        <span className="toolbar-end muted">{results.length} campaigns</span>
      </div>
      {results.length ? (
        <div className="campaign-grid">
          {results.map((c) => (
            <Link
              href={"/campaigns/" + c.id}
              key={c.id}
              className="campaign-card"
            >
              <div className="campaign-cover">
                <img src={`/images/${c.cover}.jpg`} alt={c.product} />
                <Badge
                  tone={
                    c.status === "Active"
                      ? "green"
                      : c.status === "Paused"
                        ? "amber"
                        : "neutral"
                  }
                  dot
                >
                  {c.status}
                </Badge>
                <span className="cover-type">{c.type} campaign</span>
              </div>
              <div className="campaign-card-body">
                <span className="card-eyebrow">{c.product}</span>
                <h3>{c.title}</h3>
                <div className="card-meta">
                  <span>
                    <Icon name="MapPin" size={13} />
                    {c.market}
                  </span>
                  <span>
                    <Icon name="CalendarDays" size={13} />
                    {new Date(c.end).toLocaleDateString("en-GB", {
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })}
                  </span>
                </div>
                <div className="progress">
                  <span
                    style={{
                      width: `${c.participants.length ? Math.max(10, (c.participants.filter((p) => ["published", "paid"].includes(p.stage)).length / c.participants.length) * 100) : 5}%`,
                    }}
                  />
                </div>
                <div className="campaign-card-footer">
                  <AvatarStack ids={c.participants.map((p) => p.creatorId)} />
                  <span>{c.participants.length} creators</span>
                  <strong>{money(c.budget, c.currency)}</strong>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Empty
          title="Room for your next good idea."
          description="Create a campaign, or adjust your filters to find an existing one."
          icon="Megaphone"
          action={
            has("campaigns") && (
              <Link href="/campaigns/new" className="btn btn-primary">
                Create campaign
                <Icon name="Plus" size={16} />
              </Link>
            )
          }
        />
      )}
    </>
  );
}
export function CampaignWizard() {
  const { tenant, has, transact, runAI, busy, log, toast, state } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [productId, setProductId] = useState(tenant.products[0]?.id || "");
  const [type, setType] = useState<"Fixed" | "UGC">(tenant.types[0] || "Fixed");
  const [market, setMarket] = useState(tenant.markets[0] || "United Kingdom");
  const [budget, setBudget] = useState("12000");
  const [start, setStart] = useState("2026-12-01");
  const [end, setEnd] = useState("2026-12-20");
  const [objective, setObjective] = useState("Awareness");
  const [deliverable, setDeliverable] = useState(
    tenant.types[0] === "UGC"
      ? "2 UGC videos · 30 seconds each"
      : "1 Instagram Reel + 2 Stories",
  );
  const [brief, setBrief] = useState("");
  const [sourceOpportunity, setSourceOpportunity] =
    useState<Opportunity | null>(null);
  const [sourceNotice, setSourceNotice] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const product = tenant.products.find((p) => p.id === productId)!;
  const fees = creators
    .filter((c) => selected.includes(c.id))
    .reduce((s, c) => s + c.fee, 0);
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
    return `CAMPAIGN: ${campaignTitle}\n\nTHE IDEA\nBring ${featured.name} into an honest story that reflects ${tenant.name}. Our objective is ${objective.toLowerCase()} in ${targetMarket}.\n\nPRODUCT FACTS\n${featured.description}\n\n${insight ? opportunityBrief(insight) : "CREATIVE DIRECTION\nOpen with an engaging moment in the first 3 seconds. Show the product in natural light, explain how it fits your routine, and share your personal experience. Keep your own voice."}\n\nDELIVERABLES\n${deliverable}. Submit a script and content draft for brand review before ${end}.\n\nMUST-HAVES\nMention ${featured.name} by name. Include a product close-up and a clear call to discover ${tenant.name}. Place #ad or an appropriate paid-partnership label at the start. Avoid unsupported clinical, environmental or absolute claims.\n\nBRAND CONTEXT\n${tenant.knowledge}\n\nSUCCESS LOOKS LIKE\nRelevant reach, saves and meaningful engagement. Review results after publication; do not promise sales outcomes.`;
  }
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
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
  }, [tenant.id]);
  function resetBriefContext() {
    if (brief) {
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
    if (!productId) {
      setError("Select a product for this campaign.");
      return false;
    }
    if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) {
      setError("Set a campaign budget greater than zero.");
      return false;
    }
    if (!start || !end || end < start) {
      setError("The end date must be on or after the start date.");
      return false;
    }
    setError("");
    return true;
  }
  function next() {
    if (step === 0 && !detailsValid()) return;
    if (step === 1 && brief.trim().length < 80) {
      setError(
        "Add a brief of at least 80 characters, including the product, message and deliverables.",
      );
      return;
    }
    if (step === 2 && (!selected.length || fees > Number(budget))) {
      setError(
        !selected.length
          ? "Choose at least one creator."
          : "The estimated creator fees exceed your budget. Remove a creator or increase the budget.",
      );
      return;
    }
    setError("");
    setStep(step + 1);
  }
  function save(draft = false) {
    if (!detailsValid()) return;
    if (
      !draft &&
      (!accepted ||
        !selected.length ||
        fees > Number(budget) ||
        brief.length < 80)
    )
      return;
    const id = uid();
    const c: Campaign = {
      id,
      tenantId: tenant.id,
      title: title.trim(),
      type,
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
      opportunity,
      selected,
      participants: [],
      cover: "campaign-serum",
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
    router.push("/campaigns/" + id);
  }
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
          <Link href="/settings" className="btn btn-primary">
            Add your first product
            <Icon name="ArrowRight" size={16} />
          </Link>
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
        <p className="opportunity-context-notice" role="status">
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
            disabled={i > step}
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
        <section className="panel wizard-panel">
          {step === 0 ? (
            <>
              <h2>First, a little context.</h2>
              <p className="muted">
                The foundations for a campaign that feels like your brand.
              </p>
              <Field label="Campaign name">
                <input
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
                  </Select>
                </Field>
              </div>
              <Field label="Campaign format">
                <div className="format-options">
                  {tenant.types.map((t) => (
                    <button
                      key={t}
                      className={type === t ? "selected" : ""}
                      onClick={() => {
                        setType(t);
                        setDeliverable(
                          t === "UGC"
                            ? "2 UGC videos · 30 seconds each"
                            : "1 Instagram Reel + 2 Stories",
                        );
                      }}
                    >
                      <Icon
                        name={t === "Fixed" ? "Megaphone" : "Clapperboard"}
                        size={22}
                      />
                      <span>
                        <strong>
                          {t === "Fixed"
                            ? "Fixed-fee collaboration"
                            : "UGC content creation"}
                        </strong>
                        <small>
                          {t === "Fixed"
                            ? "A clear fee. Creator-published content."
                            : "Authentic assets for your own channels."}
                        </small>
                      </span>
                      <span className="radio-mark" />
                    </button>
                  ))}
                </div>
              </Field>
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
                  <input
                    type="number"
                    min="1"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </Field>
                <Field label="Start date">
                  <input
                    type="date"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </Field>
                <Field label="End date">
                  <input
                    type="date"
                    value={end}
                    min={start}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Deliverables per creator">
                <input
                  value={deliverable}
                  onChange={(e) => setDeliverable(e.target.value)}
                  placeholder="1 Reel + 2 Stories"
                />
              </Field>
            </>
          ) : step === 1 ? (
            <>
              <div className="panel-head no-padding">
                <div>
                  <h2>A brief with room for creativity.</h2>
                  <p>Start with AI, then make it your own.</p>
                </div>
                <AIButton
                  busy={busy === "brief"}
                  onClick={() => runAI("brief", () => setBrief(buildBrief()))}
                >
                  Generate brief
                </AIButton>
              </div>
              {opportunity && (
                <OpportunityEvidence opportunity={opportunity} compact />
              )}
              <textarea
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
              <div className="panel-head no-padding">
                <div>
                  <h2>Good stories need the right voices.</h2>
                  <p>Review the match. Make the final call.</p>
                </div>
                <AIButton
                  busy={busy === "matching"}
                  onClick={() =>
                    runAI("matching", () =>
                      setSelected(
                        creators
                          .filter((c) => c.country === market)
                          .sort((a, b) => b.match - a.match)
                          .slice(0, 3)
                          .map((c) => c.id),
                      ),
                    )
                  }
                >
                  Find matches
                </AIButton>
              </div>
              <div className="wizard-creators">
                {[...creators]
                  .sort(
                    (a, b) =>
                      Number(b.country === market) -
                        Number(a.country === market) || b.match - a.match,
                  )
                  .map((c) => (
                    <label
                      className={`wizard-creator ${selected.includes(c.id) ? "selected" : ""}`}
                      key={c.id}
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(c.id)}
                        onChange={() =>
                          setSelected(
                            selected.includes(c.id)
                              ? selected.filter((id) => id !== c.id)
                              : [...selected, c.id],
                          )
                        }
                      />
                      <Avatar id={c.id} size={46} />
                      <div>
                        <strong>
                          {c.name}
                          <Badge tone="green">{c.match}% fit</Badge>
                        </strong>
                        <span>
                          {c.country} · {compact(c.followers)} followers ·{" "}
                          {c.engagement}% engagement
                        </span>
                        <small>
                          {c.quality}% real audience. {c.category} storytelling
                          with a personal point of view.
                        </small>
                      </div>
                      <b>{money(c.fee)}</b>
                    </label>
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
                Review the essentials. You’ll personalize invitations in your
                campaign workspace.
              </p>
              <div className="review-summary">
                {[
                  ["Campaign", title],
                  ["Product", product.name],
                  [
                    "Format",
                    type === "Fixed"
                      ? "Fixed-fee collaboration"
                      : "UGC content creation",
                  ],
                  ["Market", market],
                  ["Timeline", `${start} → ${end}`],
                  ["Deliverables", deliverable],
                  ["Campaign budget", money(Number(budget))],
                  ["Estimated creator fees", money(fees)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <span>{k}</span>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>
              <div className="selected-people">
                {creators
                  .filter((c) => selected.includes(c.id))
                  .map((c) => (
                    <div key={c.id}>
                      <Avatar id={c.id} size={38} />
                      <span>{c.name}</span>
                      <Badge tone="green">{c.match}% fit</Badge>
                    </div>
                  ))}
              </div>
              <label className="checkbox-label approval-checkbox">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                />
                <span>
                  I approve this brief, creator shortlist and campaign budget.
                  Invitations will be reviewed before sending.
                </span>
              </label>
            </>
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
        </section>
        <aside className="wizard-aside">
          <div className="aside-brand">
            <span className="workspace-icon">{tenant.initials}</span>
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
          <div className="source-note">
            <Icon name="Lock" size={14} />
            Nothing is sent until you approve it.
          </div>
        </aside>
      </div>
    </>
  );
}
export function CampaignDetail({ id }: { id: string }) {
  const { campaigns, tenant, has, updateCampaign, log, toast } = useStore();
  const c = campaigns.find((c) => c.id === id);
  const [tab, setTab] = useState("Overview");
  const [edit, setEdit] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBudget, setEditBudget] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [brief, setBrief] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const decisionLog = useStoreDecisionLog(id);
  useEffect(() => {
    if (c) {
      setBrief(c.brief);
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
          <Link href="/campaigns" className="btn btn-primary">
            View campaigns
          </Link>
        }
      />
    );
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
          <img src={`/images/${c.cover}.jpg`} alt={c.product} />
        </div>
        <div>
          <div className="inline">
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
              <Icon name="Megaphone" size={14} />
              {c.type} campaign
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
      <div className="tabs">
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
      </div>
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
            <section className="panel">
              <div className="panel-head">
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
              </div>
              {c.participants.length ? (
                c.participants.map((p) => (
                  <div className="participant-row" key={p.creatorId}>
                    <Avatar id={p.creatorId} size={42} />
                    <div>
                      <strong>
                        {creators.find((cr) => cr.id === p.creatorId)?.name}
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
            </section>
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>The story so far</h3>
                  <p>Your campaign’s decisions, all connected.</p>
                </div>
                <Icon name="Clock" size={18} />
              </div>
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
            </section>
          </div>
        </>
      ) : tab === "Brief" ? (
        <section className="panel padded">
          <div className="panel-head no-padding">
            <div>
              <h2>The creative direction</h2>
              <p>
                Give your creators a clear purpose, and space to be themselves.
              </p>
            </div>
            <Badge tone={c.briefApproved ? "green" : "amber"}>
              {c.briefApproved ? "Approved brief" : "Awaiting approval"}
            </Badge>
          </div>
          {c.opportunity && (
            <OpportunityEvidence opportunity={c.opportunity} compact />
          )}
          <textarea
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
        </section>
      ) : tab === "Creators" ? (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>A shortlist with purpose</h3>
              <p>
                {selectedCreators.length} creators ·{" "}
                {money(selectedCreators.reduce((s, cr) => s + cr.fee, 0))}{" "}
                estimated fees
              </p>
            </div>
            <div className="inline">
              <Link href="/creators" className="btn btn-secondary">
                <Icon name="Plus" size={15} />
                Find creators
              </Link>
              <Button
                disabled={
                  !has("campaigns") ||
                  !selectedCreators.length ||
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
          </div>
          {selectedCreators.map((cr) => (
            <div className="shortlist-row" key={cr.id}>
              <Avatar id={cr.id} size={50} />
              <div>
                <strong>
                  {cr.name}
                  <Badge tone="green">{cr.match}% fit</Badge>
                </strong>
                <p>
                  {cr.audience}% local audience · {cr.engagement}% engagement ·{" "}
                  {cr.quality}% authentic followers
                </p>
                <span>
                  {cr.category} storytelling that aligns with a real-life
                  product routine.
                </span>
              </div>
              <strong>{money(cr.fee)}</strong>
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
          ))}
          {!selectedCreators.length && (
            <Empty
              title="The right people are out there."
              description="Find your first creator and add them to this campaign."
              icon="UsersRound"
            />
          )}
        </section>
      ) : tab === "Outreach" ? (
        <CampaignOutreach campaign={c} />
      ) : tab === "Content" ? (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Ideas becoming something real</h3>
              <p>
                Scripts, drafts and final deliverables, from the same
                conversation.
              </p>
            </div>
            <Link className="btn btn-secondary" href="/content">
              Open review inbox
              <Icon name="ArrowUpRight" size={16} />
            </Link>
          </div>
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
        </section>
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
          <section className="panel padded">
            <div className="panel-head no-padding">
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
            </div>
            <AIResult title="A stronger starting point for the next campaign">
              <p>
                {finished
                  ? `${finished} collaboration${finished > 1 ? "s have" : " has"} delivered for ${c.product} in ${c.market}. Compare audience relevance and content format before reallocating the remaining ${money(c.budget - committed)}. The sample results describe engagement; they do not establish sales impact.`
                  : "The first results will appear once creators deliver their content. Product and market tags already connect each collaboration to this campaign."}
              </p>
              <div className="inline">
                <Link href="/intelligence" className="text-link">
                  Ask why it worked
                  <Icon name="ArrowUpRight" size={15} />
                </Link>
                <Link href="/payments" className="text-link">
                  Review payments
                  <Icon name="ArrowUpRight" size={15} />
                </Link>
              </div>
            </AIResult>
          </section>
        </>
      )}
      <Modal
        open={edit}
        onClose={() => setEdit(false)}
        title="A little refinement"
      >
        <Field label="Campaign name">
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
        </Field>
        <div className="form-grid">
          <Field label="Budget (EUR)">
            <input
              type="number"
              value={editBudget}
              onChange={(e) => setEditBudget(e.target.value)}
              min={committed}
            />
          </Field>
          <Field label="End date">
            <input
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
export function CampaignOutreach({ campaign: c }: { campaign: Campaign }) {
  const { tenant, has, updateCampaign, runAI, busy, log, toast } = useStore();
  const [channel, setChannel] = useState("Email");
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState(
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
  const allowed =
    has("outreach") &&
    c.status === "Active" &&
    c.briefApproved &&
    c.shortlistApproved;
  function generate() {
    runAI("outreach", () =>
      setDraft(
        `Hi {{first_name}},\n\nYour thoughtful approach to {{category}} feels like a natural fit for ${tenant.name}. We’d love to create something together.\n\nFor “${c.title}”, we’re bringing ${c.product} into an authentic everyday story. We’re looking for ${c.deliverable.toLowerCase()}, with a fixed creator fee of {{fee}}. The campaign runs until ${c.end}.\n\nIf this sounds like your kind of collaboration, your brief and agreement are ready in your personal invitation. No social account connection needed.\n\nWould love to hear what you think!\nAlex · ${tenant.name}\n\nNot the right fit? You can decline the invitation — no follow-ups after you opt out.`,
      ),
    );
  }
  function personalize(cr: (typeof creators)[number]) {
    return draft
      .replaceAll("{{first_name}}", cr.name.split(" ")[0])
      .replaceAll("{{category}}", cr.category.toLowerCase())
      .replaceAll("{{fee}}", money(cr.fee, c.currency));
  }
  function send() {
    if (!allowed || !targets.length || !draft.trim() || prospective > c.budget)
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
      `${targets.length} invitations via ${channel}; terms ${c.deliverable}; 30-day organic usage; fixed fees approved.`,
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
      <section className="panel padded">
        <div className="panel-head no-padding">
          <div>
            <h2>A personal first hello.</h2>
            <p>Let AI help with the words. Keep the connection human.</p>
          </div>
          <Badge tone="purple">Outreach assistant</Badge>
        </div>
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
        <div className="inline justify-between">
          <label className="field-label" htmlFor="outreach-draft">
            Your message
          </label>
          <AIButton busy={busy === "outreach"} onClick={generate}>
            Draft a personal invitation
          </AIButton>
        </div>
        <textarea
          id="outreach-draft"
          className="outreach-editor"
          rows={15}
          placeholder="Write a warm invitation, or let Forma help you get started…"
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
              prospective > c.budget
            }
            icon="Eye"
            onClick={() => setPreview(true)}
          >
            Review invitations
          </Button>
        </div>
      </section>
      <aside className="panel padded">
        <h3>The people on the other side</h3>
        <p className="muted">
          Everyone receives their own brief, agreement and fixed fee.
        </p>
        <div className="recipient-list">
          {creators
            .filter((cr) => c.selected.includes(cr.id))
            .map((cr) => {
              const p = c.participants.find((p) => p.creatorId === cr.id);
              return (
                <label key={cr.id}>
                  <input
                    type="checkbox"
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
                  <Avatar id={cr.id} size={36} />
                  <span>
                    <strong>{cr.name}</strong>
                    <small>
                      {p ? stageLabel[p.stage] : money(cr.fee) + " · Fixed fee"}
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
      </aside>
      <Modal
        open={preview}
        onClose={() => setPreview(false)}
        title="A final look before the first hello."
        description={`${channel} · ${targets.length} personalized demo invitations. Confirming also approves the proposed scope and fixed fees.`}
        wide
      >
        <div className="invitation-previews">
          {targets.map((cr) => (
            <div key={cr.id}>
              <div className="inline">
                <Avatar id={cr.id} size={36} />
                <strong>{cr.name}</strong>
                <Badge tone="neutral">{money(cr.fee)}</Badge>
              </div>
              <pre>{personalize(cr)}</pre>
            </div>
          ))}
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setPreview(false)}>
            Keep editing
          </Button>
          <Button disabled={!allowed} icon="Send" onClick={send}>
            Approve terms & send {targets.length} invitations
          </Button>
        </div>
      </Modal>
    </div>
  );
}
