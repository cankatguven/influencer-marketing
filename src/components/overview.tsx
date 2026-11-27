"use client";
import { Select } from "./select";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import {
  agents,
  creators,
  money,
  compact,
  uid,
  type Opportunity,
} from "@/lib/model";
import {
  Icon,
  Button,
  Badge,
  PageHead,
  Metric,
  Avatar,
  AvatarStack,
  AIResult,
  AIButton,
  Toggle,
  Empty,
  DownloadCSV,
} from "./ui";
import { analyzeOpportunity, matchingSampleCreators } from "@/lib/intelligence";
import { OpportunityEvidence } from "./opportunity-evidence";
export function Dashboard() {
  const { tenant, campaigns, state, has } = useStore();
  const reviews = campaigns.flatMap((c) =>
    c.participants
      .filter((p) => p.stage.endsWith("_review"))
      .map((p) => ({ c, p })),
  );
  const active = campaigns.filter((c) => c.status === "Active");
  const totalReach = campaigns.reduce((v, c) => v + c.reach, 0);
  const committed = campaigns
    .flatMap((c) => c.participants)
    .filter((p) => !["invited", "declined"].includes(p.stage))
    .reduce((v, p) => v + p.fee, 0);
  const creatorCount = new Set(
    campaigns.flatMap((c) =>
      c.participants
        .filter((p) => p.stage !== "declined")
        .map((p) => p.creatorId),
    ),
  ).size;
  return (
    <>
      <PageHead
        eyebrow="YOUR WORKSPACE, AT A GLANCE"
        title={`Good morning, ${tenant.members.find((m) => m.id === state.memberId)?.name.split(" ")[0] || "Alex"} ☀`}
        description="Good things happen when the right people come together."
        actions={
          <>
            <span className="date-label">
              <Icon name="CalendarDays" size={15} />
              November 25, 2026
            </span>
            {has("campaigns") && (
              <Link className="btn btn-primary" href="/campaigns/new">
                <Icon name="Plus" size={16} />
                Create campaign
              </Link>
            )}
          </>
        }
      />
      <div className="overview-hero">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="ai-symbol">
              <Icon name="Sparkles" size={15} />
            </span>{" "}
            A LITTLE INTELLIGENCE. A LOT OF POSSIBILITY.
          </div>
          <h2>
            Your next great campaign
            <br />
            starts with <em>a little insight.</em>
          </h2>
          <p>
            Spot what’s growing. Find your people. Make something
            <br className="desktop-br" /> that means something — with AI by your
            side.
          </p>
          <Link href="/intelligence" className="btn btn-primary">
            Explore your opportunities
            <Icon name="ArrowUpRight" size={16} />
          </Link>
          <div className="hero-proof">
            <span className="live-dot" />
            {tenant.products.length
              ? `${tenant.products.length} product signals for ${tenant.name}`
              : `Your next chapter starts here, ${tenant.name}`}
            <span>Updated today</span>
          </div>
        </div>
        <div className="hero-art">
          <div className="orb orb-one" />
          <div className="orb orb-two" />
          <div className="orb orb-three" />
          <div className="orbit-line" />
          <div className="floating-insight">
            <span className="float-icon">
              <Icon name="TrendingUp" size={21} />
            </span>
            <div>
              <span>A trend worth your attention</span>
              <strong>
                {tenant.products[0]?.category === "Style"
                  ? "Everyday essentials"
                  : "Skin-first beauty"}
              </strong>
              <small>
                <b>+{tenant.products[0]?.trend || 34}%</b> interest this month
              </small>
            </div>
            <svg width="76" height="40" viewBox="0 0 76 40">
              <path
                d="M0 35L10 30L20 33L30 20L40 24L50 12L60 17L76 3"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </div>
          <div className="floating-match">
            <div className="small-avatars">
              <Avatar id="maya" size={30} />
              <Avatar id="sofia" size={30} />
              <Avatar id="emma" size={30} />
            </div>
            <span>
              Your people are out there.
              <br />
              <strong>Let’s find them.</strong>
            </span>
            <span className="match-star">✧</span>
          </div>
          <span className="art-cross">✧</span>
        </div>
      </div>
      <div className="metrics-grid">
        <Metric
          label="Active campaigns"
          value={String(active.length).padStart(2, "0")}
          icon="Megaphone"
          sub={`${campaigns.filter((c) => c.status === "Draft").length} ready for your next move`}
        />
        <Metric
          label="Creator partnerships"
          value={String(creatorCount).padStart(2, "0")}
          icon="UsersRound"
          sub="Great people. Shared ambition."
        />
        <Metric
          label="Campaign reach"
          value={compact(totalReach)}
          icon="Globe"
          change={totalReach ? "+24.8%" : undefined}
          sub={
            totalReach
              ? "across published content"
              : "Awaiting first publication"
          }
        />
        <Metric
          label="Committed budget"
          value={money(committed)}
          icon="Wallet"
          sub={`${money(active.reduce((s, c) => s + c.budget, 0))} total campaign budget`}
        />
      </div>
      <div className="dashboard-middle">
        <section className="panel attention-panel">
          <div className="panel-head">
            <div className="inline">
              <span className="small-icon peach">
                <Icon name="Flag" size={17} />
              </span>
              <h3>A little of your attention</h3>
              <span className="count-bubble">{reviews.length}</span>
            </div>
            <Link href="/content" className="text-link">
              View all
              <Icon name="ArrowRight" size={14} />
            </Link>
          </div>
          {reviews.length ? (
            reviews.slice(0, 3).map(({ c, p }) => (
              <Link
                className="attention-row"
                href={`/content?campaign=${c.id}&creator=${p.creatorId}`}
                key={c.id + p.creatorId}
              >
                <Avatar id={p.creatorId} size={43} />
                <div>
                  <strong>
                    {creators.find((cr) => cr.id === p.creatorId)?.name}’s{" "}
                    {p.stage === "script_review" ? "script" : "content"} is
                    ready
                  </strong>
                  <span>
                    {c.title}
                    <i>·</i>
                    {p.stage === "script_review"
                      ? "Script review"
                      : "Content approval"}
                  </span>
                </div>
                <Badge tone="amber">Needs review</Badge>
                <Icon name="ArrowUpRight" size={17} />
              </Link>
            ))
          ) : (
            <Empty
              title="You're all caught up"
              description="New submissions will appear here."
              icon="CheckCheck"
            />
          )}
          <div className="attention-footer">
            <Icon name="Sparkles" size={14} />
            Your AI assistants check the details. You make the decisions.
          </div>
        </section>
        <section className="next-idea">
          <span className="eyebrow">THE NEXT GOOD IDEA</span>
          <h3>
            Small routines.
            <br />
            Real influence.
          </h3>
          <p>
            Creators with everyday rituals are driving deeper conversations in{" "}
            {tenant.industry.toLowerCase()}.
          </p>
          <Link href="/creators" className="text-link">
            Meet your next collaborators
            <Icon name="ArrowUpRight" size={15} />
          </Link>
          <div className="idea-image">
            <img
              src="/images/campaign-summer.jpg"
              alt="Creator enjoying a quiet moment outdoors"
            />
            <span>Made for real life.</span>
          </div>
        </section>
      </div>
      <div className="section-head">
        <div>
          <h2>Your campaigns, in motion</h2>
          <p>From the first hello to the final little detail.</p>
        </div>
        <Link href="/campaigns" className="text-link">
          All campaigns
          <Icon name="ArrowRight" size={15} />
        </Link>
      </div>
      <div className="campaign-grid">
        {campaigns.slice(0, 3).map((c) => (
          <Link
            href={"/campaigns/" + c.id}
            key={c.id}
            className="campaign-card"
          >
            <div className="campaign-cover">
              <img src={`/images/${c.cover}.jpg`} alt={c.product} />
              <Badge tone={c.status === "Active" ? "green" : "neutral"} dot>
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
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  })}
                </span>
              </div>
              <div className="campaign-card-footer">
                <AvatarStack ids={c.participants.map((p) => p.creatorId)} />
                <span>{c.participants.length || "No"} creators</span>
                <strong>{money(c.budget, c.currency)}</strong>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
export function Intelligence() {
  const { tenant, campaigns, runAI, busy, log, has, toast, transact } =
    useStore();
  const router = useRouter();
  const [selected, setSelected] = useState(tenant.products[0]?.id || "");
  const [analysis, setAnalysis] = useState<Opportunity | null>(null);
  const [market, setMarket] = useState(tenant.markets[0] || "United Kingdom");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [range, setRange] = useState("30");
  const [metric, setMetric] = useState("Engagement");
  const [feedback, setFeedback] = useState("");
  const product =
    tenant.products.find((p) => p.id === selected) || tenant.products[0];
  const published = campaigns
    .flatMap((c) => c.participants)
    .filter((p) => ["published", "paid"].includes(p.stage));
  function ask(value = question) {
    if (!value.trim()) return;
    setQuestion(value);
    runAI("reporting", () => {
      const v = value.toLowerCase();
      if (!product) return;
      const insight = analyzeOpportunity(tenant, product, market);
      const pool = matchingSampleCreators(product, market);
      const best = pool[0];
      setAnswer(
        v.includes("budget")
          ? `${insight.recommendation} ${product.name}: ${insight.signal} illustrative interest change. ${insight.comparison} Agree fixed fees before allocating spend; the sample does not establish an optimal budget.`
          : v.includes("creator")
            ? best
              ? `${best.name} has the highest engagement rate in the relevant ${market} sample (${best.engagement}%, ${best.quality}% estimated authentic followers). This comparison covers ${pool.length} creators, filtered by country and category. Verify audience location before inviting anyone. Your ${published.length} published collaborations can provide additional campaign evidence.`
              : `No relevant creators are present in the ${market} sample for ${product.category}. Broaden discovery before allocating a creator budget; no local ranking is available.`
            : v.includes("market") || v.includes("germany")
              ? `For your selected market, ${market}: ${insight.evidence[2].finding} The ${insight.signal} catalogue interest signal is not market-specific, so it cannot establish which country has the highest demand.`
              : `${product.name}: ${insight.rationale} ${insight.comparison} Creative direction: ${insight.title} ${insight.recommendation}`,
      );
      setFeedback("");
    });
  }
  if (!tenant.products.length)
    return (
      <Empty
        title="Good insights start with a little context."
        description="Add your first product to connect market opportunities, creator recommendations and campaign ideas."
        icon="Package"
        action={
          <Link href="/settings" className="btn btn-primary">
            Build your product catalogue
            <Icon name="ArrowRight" size={16} />
          </Link>
        }
      />
    );
  return (
    <>
      <PageHead
        eyebrow="INTELLIGENCE, WITH INTENTION"
        title="A clearer view of what’s next."
        description="Turn signals into ideas. Turn ideas into your next great campaign."
        actions={
          <Badge tone="purple">
            <Icon name="Sparkles" size={13} />
            Powered by Forma intelligence
          </Badge>
        }
      />
      <div className="intelligence-grid">
        <section className="panel intelligence-main">
          <div className="panel-head">
            <div>
              <h3>Your next opportunity</h3>
              <p>Grounded in your products. Inspired by what’s growing.</p>
            </div>
            <span className="large-ai-icon">
              <Icon name="Sparkles" size={24} />
            </span>
          </div>
          <div className="product-selector">
            {tenant.products.map((p) => (
              <button
                key={p.id}
                disabled={!!busy}
                aria-pressed={selected === p.id}
                onClick={() => {
                  setSelected(p.id);
                  setAnalysis(null);
                  setAnswer("");
                }}
                className={selected === p.id ? "selected" : ""}
              >
                <div className={`product-thumbnail product-${p.id}`}>
                  <Icon name="Package" size={25} />
                </div>
                <strong>{p.name}</strong>
                <small>
                  {p.category} · {money(p.price)}
                </small>
                <span className={p.trend > 0 ? "positive" : "muted"}>
                  <Icon
                    name={p.trend < 0 ? "TrendingDown" : "TrendingUp"}
                    size={13}
                  />
                  {p.trend === 0
                    ? "Interest not measured"
                    : `${p.trend > 0 ? "+" : ""}${p.trend}% sample interest`}
                </span>
              </button>
            ))}
          </div>
          <div className="opportunity-market">
            <label htmlFor="opportunity-market">Plan for a market</label>
            <Select
              id="opportunity-market"
              value={market}
              disabled={!!busy}
              onChange={(e) => {
                setMarket(e.target.value);
                setAnalysis(null);
                setAnswer("");
              }}
            >
              {(tenant.markets.length
                ? tenant.markets
                : ["United Kingdom"]
              ).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </Select>
            <p>
              Local creator coverage · Catalogue interest is shared across
              markets.
            </p>
          </div>
          <div className="analysis-prompt">
            <div>
              <h3>There’s a story in the signals.</h3>
              <p>
                Explore market interest, brand fit and creator opportunities for{" "}
                {product?.name}.
              </p>
            </div>
            <AIButton
              busy={busy === "insights"}
              onClick={() =>
                runAI("insights", () => {
                  const result: Opportunity = {
                    ...analyzeOpportunity(tenant, product, market),
                    id: uid(),
                    createdAt: new Date().toISOString(),
                  };
                  if (
                    transact((s) => {
                      s.opportunities = [
                        result,
                        ...(s.opportunities || []),
                      ].slice(0, 50);
                    }, "campaigns")
                  ) {
                    setAnalysis(result);
                    log(
                      "Market intelligence",
                      "Opportunity analyzed",
                      `${product.name} · ${market} · ${result.coverage}`,
                    );
                  }
                })
              }
            >
              Analyze opportunity
            </AIButton>
          </div>
          {analysis && (
            <AIResult
              title={analysis.title}
              footnote="Demo analysis · Saved product facts + sample interest + local creator directory · 5 credits"
            >
              <div className="insight-result-grid">
                <div>
                  <span className="eyebrow">WHY NOW</span>
                  <h4>{analysis.signal}</h4>
                  <p>{analysis.rationale}</p>
                </div>
                <div>
                  <span className="eyebrow">THE CREATIVE DIRECTION</span>
                  <h4>{analysis.title}</h4>
                  <p>{analysis.direction}</p>
                </div>
                <div>
                  <span className="eyebrow">THE RIGHT PEOPLE</span>
                  <h4>
                    {analysis.creatorIds.length
                      ? `${analysis.creatorIds.length} local starting points`
                      : "Validate locally"}
                  </h4>
                  <p>{analysis.evidence[2].finding}</p>
                </div>
              </div>
              <OpportunityEvidence opportunity={analysis} />
              <div className="ai-recommendation">
                <Icon name="Lightbulb" size={20} />
                <p>
                  <strong>Our recommendation</strong>
                  {analysis.recommendation}
                </p>
              </div>
              {has("campaigns") && (
                <Button
                  onClick={() => {
                    log(
                      "Market intelligence",
                      "Opportunity selected",
                      `${analysis.productName} · ${analysis.market}`,
                    );
                    router.push(
                      "/campaigns/new?opportunity=" +
                        encodeURIComponent(analysis.id),
                    );
                  }}
                >
                  Turn this into a campaign
                  <Icon name="ArrowRight" size={16} />
                </Button>
              )}
            </AIResult>
          )}
        </section>
        <aside className="panel signals-panel">
          <div className="panel-head">
            <h3>On the radar</h3>
            <span className="live-dot" />
          </div>
          {[
            {
              title: "Less polish, more presence",
              tag: "CONTENT",
              text: "Routine-led stories are resonating with engaged communities.",
              growth: "+28%",
              icon: "Clapperboard",
            },
            {
              title: "The micro-creator moment",
              tag: "CREATORS",
              text: "Smaller, focused audiences show a stronger sample engagement rate.",
              growth: "+19%",
              icon: "UsersRound",
            },
            {
              title:
                tenant.products[0]?.category === "Style"
                  ? "Considered essentials"
                  : "Skin-first, always",
              tag: "PRODUCT",
              text: "Practical, product-first conversations are gaining momentum.",
              growth: product?.trend
                ? `${product.trend > 0 ? "+" : ""}${product.trend}%`
                : "Not measured",
              icon: "Package",
            },
          ].map((s) => (
            <div className="signal" key={s.title}>
              <span className="small-icon mint">
                <Icon name={s.icon} size={18} />
              </span>
              <div>
                <span className="eyebrow">{s.tag}</span>
                <h4>{s.title}</h4>
                <p>{s.text}</p>
                <span className="positive">
                  {s.growth} <small>sample signal</small>
                </span>
              </div>
            </div>
          ))}
          <span className="source-note">
            <Icon name="Info" size={13} />
            Illustrative market data for this demo
          </span>
        </aside>
      </div>
      <div className="two-columns intelligence-bottom">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Behind the numbers</h3>
              <p>A little context goes a long way.</p>
            </div>
            <Select
              aria-label="Reporting period"
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <option value="30">Last 30 days</option>
              <option value="7">Last 7 days</option>
              <option value="90">Last 90 days</option>
            </Select>
          </div>
          <div className="chart-controls">
            {["Engagement", "Reach", "Spend"].map((t) => (
              <button
                className={metric === t ? "active" : ""}
                key={t}
                onClick={() => setMetric(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="chart-title">
            <strong>
              {metric === "Engagement"
                ? range === "7"
                  ? "6.4%"
                  : range === "90"
                    ? "5.2%"
                    : "5.8%"
                : metric === "Reach"
                  ? compact(
                      campaigns.reduce((s, c) => s + c.reach, 0) *
                        (Number(range) / 30),
                    )
                  : money(
                      campaigns.reduce(
                        (s, c) =>
                          s + c.participants.reduce((n, p) => n + p.fee, 0),
                        0,
                      ),
                    )}
            </strong>
            <Badge tone="green">
              {metric === "Spend" ? "Committed fees" : "+18.6% sample change"}
            </Badge>
          </div>
          <div className="trend-chart">
            <div className="chart-y">
              <span>{metric === "Engagement" ? "8%" : "High"}</span>
              <span>{metric === "Engagement" ? "4%" : ""}</span>
              <span>0</span>
            </div>
            <svg
              viewBox="0 0 600 170"
              preserveAspectRatio="none"
              role="img"
              aria-label={`${metric} illustrative trend over ${range} days`}
            >
              <defs>
                <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--accent)"
                    stopOpacity=".16"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--accent)"
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              <path className="chart-grid" d="M0 20H600 M0 85H600 M0 150H600" />
              <path
                fill="url(#chartFill)"
                d={
                  metric === "Spend"
                    ? "M0 140L100 140L100 110L200 110L200 90L350 90L350 55L480 55L480 30L600 30V170H0Z"
                    : "M0 135C35 130 45 155 80 125S120 90 160 112S205 80 240 88S270 50 310 65S360 85 390 42S425 60 470 38S520 48 550 25L600 18V170H0Z"
                }
              />
              <path
                stroke="var(--accent)"
                strokeWidth="2.5"
                fill="none"
                d={
                  metric === "Spend"
                    ? "M0 140L100 140L100 110L200 110L200 90L350 90L350 55L480 55L480 30L600 30"
                    : "M0 135C35 130 45 155 80 125S120 90 160 112S205 80 240 88S270 50 310 65S360 85 390 42S425 60 470 38S520 48 550 25L600 18"
                }
              />
            </svg>
          </div>
          <div className="chart-x">
            <span>
              {range === "7" ? "Nov 19" : range === "90" ? "Aug 28" : "Oct 27"}
            </span>
            <span>
              {range === "7" ? "Nov 22" : range === "90" ? "Oct 12" : "Nov 10"}
            </span>
            <span>Nov 25</span>
          </div>
          <div className="panel-bottom">
            <span className="muted">
              Illustrative trend · {published.length} published collaborations
            </span>
            <button
              className="text-link"
              onClick={() =>
                DownloadCSV(
                  "forma-campaign-insights.csv",
                  [
                    "Campaign",
                    "Product",
                    "Market",
                    "Reach",
                    "Engagement",
                    "Budget",
                  ],
                  campaigns.map((c) => [
                    c.title,
                    c.product,
                    c.market,
                    c.reach,
                    c.engagement,
                    c.budget,
                  ]),
                )
              }
            >
              Export data
              <Icon name="Download" size={14} />
            </button>
          </div>
        </section>
        <section className="panel ask-panel">
          <div className="panel-head">
            <div>
              <h3>Go beyond “what”. Ask “why”.</h3>
              <p>Your workspace has a story. Let’s understand it.</p>
            </div>
            <Icon name="Sparkles" size={23} />
          </div>
          <div className="suggestion-chips">
            {[
              "Which creators are our strongest fit?",
              "Where should our next budget go?",
              "Compare our market opportunities",
            ].map((q) => (
              <button key={q} onClick={() => ask(q)} disabled={!!busy}>
                {q}
                <Icon name="ArrowUpRight" size={13} />
              </button>
            ))}
          </div>
          {answer ? (
            <div className="answer">
              <Badge tone="purple">Analysis complete</Badge>
              <p>{answer}</p>
              <div className="answer-evidence">
                <Icon name="BookOpen" size={14} />
                {campaigns.length} campaigns · {tenant.products.length} products
                · sample creator pool
              </div>
              <div className="inline">
                <span className="muted">Was this useful?</span>
                {["Helpful", "Needs more context"].map((f) => (
                  <button
                    className={`feedback-btn ${feedback === f ? "selected" : ""}`}
                    key={f}
                    onClick={() => {
                      setFeedback(f);
                      log("Reporting & insights", "Feedback: " + f, question);
                      toast("Feedback added to your decision history.");
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="ask-empty">
              <div className="insight-orb">
                <Icon name="Sparkles" size={28} />
              </div>
              <p>
                Good questions make
                <br />
                <strong>better next steps.</strong>
              </p>
            </div>
          )}
          <form
            className="ask-input"
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about your products, creators or campaigns…"
              aria-label="Ask Forma intelligence"
            />
            <button
              aria-label="Run analysis"
              disabled={!question.trim() || !!busy}
            >
              <Icon
                name={busy === "reporting" ? "LoaderCircle" : "ArrowUp"}
                size={18}
              />
            </button>
          </form>
          <span className="source-note">
            AI recommendations are illustrative and always yours to review.
          </span>
        </section>
      </div>
    </>
  );
}
export function Agents() {
  const { tenant, state, updateTenant, has, log, toast } = useStore();
  const [filter, setFilter] = useState("All agents");
  const [tab, setTab] = useState("Agents");
  const [reason, setReason] = useState(
    "Prefer clear, first-person product experiences.",
  );
  const logs = state.decisions.filter((d) => d.tenantId === tenant.id);
  return (
    <>
      <PageHead
        eyebrow="YOUR EXTENDED TEAM"
        title="Good work. Thoughtfully orchestrated."
        description="Specialist assistants for the details. Human judgment for the decisions."
        actions={
          <Badge tone="green" dot>
            {Object.values(tenant.agents).filter(Boolean).length} assistants
            active
          </Badge>
        }
      />
      <div className="orchestrator">
        <div className="orchestrator-icon">
          <Icon name="Sparkles" size={28} />
        </div>
        <div>
          <span className="eyebrow">FORMA ORCHESTRATOR</span>
          <h3>Everything in the right hands, at the right time.</h3>
          <p>
            Connected context across your brand, products and campaigns. Six
            human approval gates keep your team in control.
          </p>
        </div>
        <div className="approval-gates">
          {["Brief", "Shortlist", "Terms", "Content", "Budget", "Payout"].map(
            (g) => (
              <span key={g}>
                <Icon name="ShieldCheck" size={14} />
                {g}
              </span>
            ),
          )}
        </div>
      </div>
      <div className="tabs">
        {["Agents", "Decision history", "Learning & rules"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={tab === t ? "active" : ""}
          >
            {t}
            {t === "Decision history" && <span>{logs.length}</span>}
          </button>
        ))}
      </div>
      {tab === "Agents" ? (
        <>
          <div className="toolbar">
            <div className="filter-chips">
              {[
                "All agents",
                "Discover",
                "Brief",
                "Recruit",
                "Agree",
                "Produce",
                "Report",
                "Pay",
              ].map((f) => (
                <button
                  key={f}
                  className={filter === f ? "selected" : ""}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="agents-grid">
            {agents
              .filter((a) => filter === "All agents" || a.stage === filter)
              .map((a, i) => (
                <div className="agent-card" key={a.id}>
                  <div className="agent-card-top">
                    <span className={`agent-icon color-${i % 4}`}>
                      <Icon name={a.icon} size={22} />
                    </span>
                    <Toggle
                      label={`${a.name} enabled`}
                      checked={tenant.agents[a.id]}
                      disabled={!has("settings")}
                      onChange={() => {
                        updateTenant({
                          agents: {
                            ...tenant.agents,
                            [a.id]: !tenant.agents[a.id],
                          },
                        });
                        log(
                          "Orchestrator",
                          tenant.agents[a.id]
                            ? "Agent paused"
                            : "Agent enabled",
                          a.name,
                        );
                      }}
                    />
                  </div>
                  <span className="card-eyebrow">{a.stage}</span>
                  <h3>{a.name}</h3>
                  <p>{a.description}</p>
                  <div className="agent-card-bottom">
                    <Badge tone={tenant.agents[a.id] ? "green" : "neutral"} dot>
                      {tenant.agents[a.id] ? "Ready to help" : "Paused"}
                    </Badge>
                    <span>
                      {
                        logs.filter(
                          (d) =>
                            d.agent.toLowerCase().includes(a.id) ||
                            d.agent === a.name,
                        ).length
                      }{" "}
                      activities
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </>
      ) : tab === "Decision history" ? (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>A record of every next step</h3>
              <p>
                Recommendations, approvals and feedback, with the context behind
                them.
              </p>
            </div>
            <Button
              variant="secondary"
              icon="Download"
              onClick={() =>
                DownloadCSV(
                  "forma-decision-history.csv",
                  ["Time", "Agent", "Action", "Reason"],
                  logs.map((l) => [l.time, l.agent, l.action, l.reason]),
                )
              }
            >
              Export history
            </Button>
          </div>
          {logs.length ? (
            <div className="decision-list">
              {logs.map((l) => (
                <div key={l.id}>
                  <span className="timeline-dot">
                    <Icon name="Check" size={13} />
                  </span>
                  <div>
                    <strong>{l.action}</strong>
                    <p>{l.reason}</p>
                    <span>{l.agent}</span>
                  </div>
                  <time>
                    {new Date(l.time).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    })}
                  </time>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="A fresh beginning"
              description="Your workspace decisions will be recorded here."
              icon="BookOpen"
            />
          )}
        </section>
      ) : (
        <div className="two-columns">
          <section className="panel padded">
            <Badge tone="purple">Human-approved learning</Badge>
            <h2 className="mt">Your judgment shapes the next suggestion.</h2>
            <p className="muted">
              Approvals and feedback build a reviewable record. A proposed rule
              only takes effect after your team approves it.
            </p>
            <div className="rule-version">
              <Icon name="ShieldCheck" size={22} />
              <div>
                <strong>Brand claims playbook</strong>
                <p>
                  Version 1.{tenant.ruleVersion} · {tenant.name}
                </p>
              </div>
              <Badge tone="green">Active</Badge>
            </div>
            <div className="demo-note">
              <Icon name="Info" size={18} />
              <p>
                This presentation records feedback and rule versions locally. It
                does not train or update a live AI model.
              </p>
            </div>
          </section>
          <section className="panel padded">
            {tenant.ruleVersion === 1 && !tenant.ruleDismissed ? (
              <>
                <span className="eyebrow">PROPOSED RULE UPDATE</span>
                <h3 className="mt">Make product claims more personal.</h3>
                <p className="muted">
                  Prefer “feels light on my skin” to absolute product claims.
                  Require a source before approving clinical language.
                </p>
                <label className="field">
                  <span>Decision reason</span>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                  />
                </label>
                <div className="dialog-actions">
                  <Button
                    variant="secondary"
                    disabled={!has("settings")}
                    onClick={() => {
                      updateTenant({ ruleDismissed: true });
                      log("Orchestrator", "Rule proposal dismissed", reason);
                      toast("Proposal dismissed. Current rules remain active.");
                    }}
                  >
                    Dismiss
                  </Button>
                  <Button
                    disabled={!has("settings") || !reason.trim()}
                    onClick={() => {
                      updateTenant({ ruleVersion: 2 });
                      log(
                        "Orchestrator",
                        "Claims playbook v1.2 approved",
                        reason,
                      );
                      toast("Rule v1.2 is active in this workspace.");
                    }}
                  >
                    Approve rule
                    <Icon name="Check" size={15} />
                  </Button>
                </div>
              </>
            ) : (
              <Empty
                icon="CheckCircle2"
                title="No pending rule changes"
                description={`Your brand claims playbook v1.${tenant.ruleVersion} is current. Future proposals will be waiting for your review.`}
              />
            )}
          </section>
        </div>
      )}
    </>
  );
}
