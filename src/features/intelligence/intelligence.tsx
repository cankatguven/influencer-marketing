"use client";
import { useQueryState } from "@/hooks/use-navigation-state";
import { useSessionState } from "@/hooks/use-session-state";

import {
ButtonLink,
Card,
CardFooter,
CardHeader,
Input,
} from "@/components/ui";

import { DownloadCSV } from "@/lib/download";

import {
AIButton,
AIResult,
Badge,
Button,
Empty,
Icon,
PageHead,
} from "@/components/ui";
import { Select } from "@/components/ui/select";
import { OpportunityEvidence } from "@/features/intelligence/opportunity-evidence";
import { analyzeOpportunity,matchingSampleCreators } from "@/lib/intelligence";
import { useImagery } from "@/lib/imagery";
import { compact,money,price,uid,type Opportunity } from "@/lib/model";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";


export function Intelligence() {
  const { tenant, campaigns, runAI, busy, log, has, toast, transact } =
    useStore();
  const imagery = useImagery();
  const router = useRouter();
  const [selected, setSelected] = useQueryState("product", tenant.products[0]?.id || "", { values: tenant.products.map((p) => p.id) });
  const [market, setMarket] = useQueryState("market", tenant.markets[0] || "United Kingdom", { values: tenant.markets });
  const [analysis, setAnalysis] = useSessionState<Opportunity | null>(`insight:${tenant.id}:${selected}:${market}:analysis`, null);
  const [question, setQuestion] = useSessionState(`insight:${tenant.id}:${selected}:${market}:question`, "");
  const [answer, setAnswer] = useSessionState(`insight:${tenant.id}:${selected}:${market}:answer`, "");
  const [range, setRange] = useSessionState(`insight:${tenant.id}:${selected}:${market}:range`, "30");
  const [metric, setMetric] = useSessionState(`insight:${tenant.id}:${selected}:${market}:metric`, "Engagement");
  const [feedback, setFeedback] = useSessionState(`insight:${tenant.id}:${selected}:${market}:feedback`, "");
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
          <ButtonLink variant="primary" href="/products">
            Build your product catalogue
            <Icon name="ArrowRight" size={16} />
          </ButtonLink>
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
            Powered by dubme intelligence
          </Badge>
        }
      />
      <div className="intelligence-grid">
        <Card as="section" className="intelligence-main">
          <CardHeader>
            <div>
              <h3>Your next opportunity</h3>
              <p>Grounded in your products. Inspired by what’s growing.</p>
            </div>
            <span className="large-ai-icon">
              <Icon name="Sparkles" size={24} />
            </span>
          </CardHeader>
          <div className="product-selector">
            {tenant.products.map((p) => (
              <button
                key={p.id}
                disabled={!!busy}
                aria-pressed={selected === p.id}
                onClick={() => {
                  setSelected(p.id);
                }}
                className={selected === p.id ? "selected" : ""}
              >
                <div className="product-thumbnail">
                  <img src={imagery.product(p.id)} alt="" />
                </div>
                <strong>{p.name}</strong>
                <small>
                  {p.category} · {price(p.price)}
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
        </Card>
        <Card as="aside" className="signals-panel">
          <CardHeader>
            <h3>On the radar</h3>
            <span className="live-dot" />
          </CardHeader>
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
        </Card>
      </div>
      <div className="two-columns intelligence-bottom">
        <Card as="section">
          <CardHeader>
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
          </CardHeader>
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
            <div className="chart-y flex flex-col justify-between py-[10px] px-0 text-[10px] text-text w-[24px]">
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
          <div className="chart-x flex justify-between text-text text-[10px] mt-[5px] mr-[25px] mb-[22px] ml-[50px]">
            <span>
              {range === "7" ? "Nov 19" : range === "90" ? "Aug 28" : "Oct 27"}
            </span>
            <span>
              {range === "7" ? "Nov 22" : range === "90" ? "Oct 12" : "Nov 10"}
            </span>
            <span>Nov 25</span>
          </div>
          <CardFooter>
            <span className="muted">
              Illustrative trend · {published.length} published collaborations
            </span>
            <button
              className="text-link"
              onClick={() =>
                DownloadCSV(
                  "dubme-campaign-insights.csv",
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
                    // Public campaigns have no measured results or published budget.
                    c.publicInfo ? "" : c.reach,
                    c.publicInfo ? "" : c.engagement,
                    c.publicInfo ? "" : c.budget,
                  ]),
                )
              }
            >
              Export data
              <Icon name="Download" size={14} />
            </button>
          </CardFooter>
        </Card>
        <Card as="section" className="ask-panel">
          <CardHeader>
            <div>
              <h3>Go beyond “what”. Ask “why”.</h3>
              <p>Your workspace has a story. Let’s understand it.</p>
            </div>
            <Icon name="Sparkles" size={23} />
          </CardHeader>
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
              <div className="answer-evidence flex items-center gap-[6px] text-[10px] text-ai-text mb-[20px]">
                <Icon name="BookOpen" size={14} />
                {campaigns.length} campaigns · {tenant.products.length} products
                · sample creator pool
              </div>
              <div className="inline-group">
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
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about your products, creators or campaigns…"
              aria-label="Ask dubme intelligence"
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
        </Card>
      </div>
    </>
  );
}
