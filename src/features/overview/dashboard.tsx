"use client";
import { ButtonLink,Card,CardHeader } from "@/components/ui";
import { useCampaignMetrics } from "@/features/campaigns/use-campaign-metrics";
import { creatorDirectory } from "@/features/creators/creator-directory";

import {
Avatar,
AvatarStack,
Badge,
Empty,
Icon,
Metric,
PageHead,
} from "@/components/ui";
import { useImagery } from "@/lib/imagery";
import { compact,money } from "@/lib/model";
import { useStore } from "@/lib/store";
import Link from "next/link";
import { BrandHero } from "./brand-hero";
import type { CSSProperties } from "react";

export function Dashboard() {
  const { tenant, campaigns, state, has } = useStore();
  const creators = creatorDirectory(tenant);
  const { reviews, active, totalReach, committed, creatorCount } =
    useCampaignMetrics(campaigns);
  const imagery = useImagery();
  const { story } = imagery;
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
              <ButtonLink variant="primary" href="/campaigns/new">
                <Icon name="Plus" size={16} />
                Create campaign
              </ButtonLink>
            )}
          </>
        }
      />
      {imagery.kit && imagery.heroImage ? (
        <BrandHero
          tenant={tenant}
          kit={imagery.kit}
          image={imagery.heroImage}
        />
      ) : (
        <div
          className={`overview-hero ${imagery.heroImage ? "has-photo" : ""} ${story.heroDark ? `theme-${tenant.theme} scheme-dark` : ""}`}
          style={
            imagery.heroImage
              ? ({ "--hero-photo": `url(${imagery.heroImage})` } as CSSProperties)
              : undefined
          }
        >
          {imagery.heroImage && (
            <div className="hero-photo">
              <img src={imagery.heroImage} alt={story.hero?.alt ?? ""} />
            </div>
          )}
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
            <ButtonLink variant="primary" href="/intelligence">
              Explore your opportunities
              <Icon name="ArrowUpRight" size={16} />
            </ButtonLink>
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
                <strong>{story.trend}</strong>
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
      )}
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
        <Card as="section" className="attention-panel">
          <CardHeader>
            <div className="inline-group">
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
          </CardHeader>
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
        </Card>
        <section className="next-idea">
          <span className="eyebrow">THE NEXT GOOD IDEA</span>
          <h3>
            {story.ideaTitle[0]}
            <br />
            {story.ideaTitle[1]}
          </h3>
          <p>
            {story.ideaText} {tenant.industry.toLowerCase()}.
          </p>
          <Link href="/creators" className="text-link">
            Meet your next collaborators
            <Icon name="ArrowUpRight" size={15} />
          </Link>
          <div className="idea-image">
            <img src={imagery.ideaImage} alt={story.ideaAlt} />
            <span>{story.ideaTag}</span>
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
              <img src={imagery.cover(c.cover)} alt={c.product} />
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
