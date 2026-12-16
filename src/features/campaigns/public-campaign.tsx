"use client";
import Link from "next/link";
import { Badge, Card, CardHeader, Icon } from "@/components/ui";
import type { Campaign, PublicInfo } from "@/domain/types";
import { useImagery } from "@/lib/imagery";

/** A campaign the brand has already run in public: published facts and their sources, read-only. */
export function PublicCampaign({
  campaign: c,
  info,
}: {
  campaign: Campaign;
  info: PublicInfo;
}) {
  const imagery = useImagery();
  const facts = [
    ["With", info.partners],
    ["Where it ran", info.channels],
    ["Format", c.deliverable],
    ["Budget", "Not disclosed"],
  ];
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
            <Badge tone={c.status === "Active" ? "green" : "neutral"} dot>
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
              {info.period}
            </span>
          </div>
        </div>
      </div>
      <div className="readonly-banner">
        <Icon name="Info" size={16} />
        This campaign is managed outside dubme, so you only see what has been
        published about it. {info.note}
      </div>
      <div className="two-columns public-campaign">
        <Card as="section">
          <CardHeader>
            <div>
              <h3>The idea</h3>
              <p>What the campaign set out to do.</p>
            </div>
            <Icon name="FileText" size={18} />
          </CardHeader>
          <p className="public-campaign-text">{c.brief}</p>
          <dl className="public-campaign-facts">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card as="section">
          <CardHeader>
            <div>
              <h3>Worth knowing</h3>
              <p>As reported by the sources below.</p>
            </div>
            <Icon name="Sparkles" size={18} />
          </CardHeader>
          <div className="decision-list">
            {info.highlights.map((h) => (
              <div key={h.title}>
                <span className="timeline-dot">
                  <Icon name="Check" size={12} />
                </span>
                <div>
                  <strong>{h.title}</strong>
                  <p>{h.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="public-campaign-sources">
            <strong>Sources</strong>
            {info.sources.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                {s.name}
                <Icon name="ExternalLink" size={14} />
              </a>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
