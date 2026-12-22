"use client";

import { Icon } from "@/components/ui";
import { compact } from "@/lib/model";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CreatorEnrichment, Share } from "./creator-enrichment-types";
import type { LookupPlatform } from "./creator-lookup-types";

/** Panels a full profile adds to the creator page: audience, growth and brand work. */

export function languageName(code: string | null) {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function percent(share: number) {
  const value = share * 100;
  if (value > 0 && value < 1) return "<1%";
  return `${value >= 10 ? Math.round(value) : Number(value.toFixed(1))}%`;
}

/** "25-34" reads "25–34"; "65-" reads "65+". */
function ageLabel(label: string) {
  return label.replace(/-$/, "+").replace("-", "–");
}

function sentence(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ");
}

const followerTypes: Record<string, string> = {
  real_person: "Real people",
  mass_follower: "Mass followers",
  influencer: "Influencers",
  suspicious: "Suspicious accounts",
};
const qualityLevels = { best: "High", normal: "Average", low: "Low" } as const;

function ShareBars({
  title,
  items,
  label = sentence,
}: {
  title: string;
  items: Share[];
  label?: (value: string) => string;
}) {
  if (!items.length) return null;
  return (
    <div className="insight-block">
      <h3>{title}</h3>
      <ul className="insight-bars">
        {items.map((item) => (
          <li key={item.label}>
            <span className="insight-bar-label">{label(item.label)}</span>
            <span className="insight-bar-track" aria-hidden="true">
              <span style={{ width: `${Math.max(item.share * 100, 1)}%` }} />
            </span>
            <strong>{percent(item.share)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GenderSplit({ genders }: { genders: Share[] }) {
  const ordered = ["female", "male"]
    .map((key) => genders.find((g) => g.label.toLowerCase() === key))
    .filter((g): g is Share => !!g);
  if (!ordered.length) return null;
  const names: Record<string, string> = { female: "Women", male: "Men" };
  const describe = ordered
    .map((g) => `${names[g.label.toLowerCase()]} ${percent(g.share)}`)
    .join(", ");
  return (
    <div className="insight-block">
      <h3>Gender</h3>
      <div className="insight-split" role="img" aria-label={describe}>
        {ordered.map((g, index) => (
          <span
            key={g.label}
            className={index ? "is-second" : undefined}
            style={{ flexGrow: g.share }}
          />
        ))}
      </div>
      <ul className="insight-legend">
        {ordered.map((g, index) => (
          <li key={g.label}>
            <i className={index ? "is-second" : undefined} aria-hidden="true" />
            {names[g.label.toLowerCase()]}
            <strong>{percent(g.share)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Women and men in each age group, on one scale so the groups compare. */
function AgeGender({
  rows,
}: {
  rows: { label: string; female: number; male: number }[];
}) {
  const shown = rows.filter((row) => row.female + row.male > 0);
  if (!shown.length) return null;
  const largest = Math.max(...shown.map((row) => row.female + row.male));
  return (
    <div className="insight-block">
      <h3>Age and gender</h3>
      <ul className="insight-bars insight-age-gender">
        {shown.map((row) => (
          <li key={row.label}>
            <span className="insight-bar-label">{ageLabel(row.label)}</span>
            <span
              className="insight-bar-track"
              role="img"
              aria-label={`${ageLabel(row.label)}: women ${percent(row.female)}, men ${percent(row.male)}`}
            >
              <span className="insight-pair">
                {row.female > 0 && (
                  <span style={{ width: `${(row.female / largest) * 100}%` }} />
                )}
                {row.male > 0 && (
                  <span
                    className="is-second"
                    style={{ width: `${(row.male / largest) * 100}%` }}
                  />
                )}
              </span>
            </span>
            <strong>
              {percent(row.female)} <span>·</span> {percent(row.male)}
            </strong>
          </li>
        ))}
      </ul>
      <ul className="insight-legend">
        <li>
          <i aria-hidden="true" />
          Women
        </li>
        <li>
          <i className="is-second" aria-hidden="true" />
          Men
        </li>
      </ul>
    </div>
  );
}

/** "0-500" reads "Under 500"; "1500+" or "1500-" reads "1,500 or more". */
function bracketLabel(label: string) {
  const n = (value: string) => Number(value).toLocaleString("en-GB");
  const range = label.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (range) return range[1] === "0" ? `Under ${n(range[2])}` : `${n(range[1])}–${n(range[2])}`;
  const open = label.match(/^(\d+)\s*[+-]$/);
  return open ? `${n(open[1])} or more` : label;
}

/** Share of followers who follow at most 1,500 accounts, so likely see the creator's posts. */
function reachable(brackets: Share[]) {
  const below = brackets.filter((b) => {
    const to = Number(b.label.split("-")[1]);
    return Number.isFinite(to) && to > 0 && to <= 1500;
  });
  return below.length ? below.reduce((sum, b) => sum + b.share, 0) : null;
}

function Tile({
  icon,
  label,
  value,
  note,
}: {
  icon: string;
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="insight-tile">
      <span>
        <Icon name={icon} size={13} /> {label}
      </span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

export function AudiencePanel({ profile }: { profile: CreatorEnrichment }) {
  const audience = profile.audience;
  const quality = audience?.credibility;
  const country = audience?.countries[0];
  const age = audience?.ages.reduce<Share | null>(
    (top, a) => (!top || a.share > top.share ? a : top),
    null,
  );
  const reach = audience ? reachable(audience.reachability) : null;
  return (
    <section className="profile-panel" aria-label="Audience">
      <header>
        <h2>Audience</h2>
        <span>Estimated from a sample of followers</span>
      </header>
      {!audience ? (
        <p className="profile-muted">
          No audience analysis is available for this creator yet.
        </p>
      ) : (
        <>
          <div className="insight-tiles">
            {quality?.score != null && (
              <Tile
                icon="ShieldCheck"
                label="Audience quality"
                value={`${Math.round(quality.score)}/100`}
                note={
                  quality.level
                    ? `${qualityLevels[quality.level]} share of genuine followers`
                    : undefined
                }
              />
            )}
            {country && (
              <Tile
                icon="MapPin"
                label="Top country"
                value={country.label}
                note={`${percent(country.share)} of followers`}
              />
            )}
            {age && (
              <Tile
                icon="UsersRound"
                label="Core age group"
                value={ageLabel(age.label)}
                note={`${percent(age.share)} of followers`}
              />
            )}
            {reach != null && (
              <Tile
                icon="Eye"
                label="Reachable audience"
                value={percent(Math.min(reach, 1))}
                note="Follow 1,500 accounts or fewer"
              />
            )}
          </div>
          <div className="insight-grid">
            <ShareBars
              title="Countries"
              items={audience.countries.slice(0, 5)}
              label={(v) => v}
            />
            <ShareBars title="Age" items={audience.ages} label={ageLabel} />
            <div className="insight-stack">
              <GenderSplit genders={audience.genders} />
              <ShareBars
                title="Languages"
                items={audience.languages.slice(0, 3)}
                label={(code) => languageName(code) ?? code}
              />
            </div>
            <ShareBars
              title="Follower types"
              items={quality?.types ?? []}
              label={(type) => followerTypes[type] ?? sentence(type)}
            />
            <AgeGender rows={audience.ageGender} />
            <ShareBars
              title="Accounts their followers follow"
              items={audience.reachability}
              label={bracketLabel}
            />
          </div>
          {audience.interests.length > 0 && (
            <div className="profile-signals insight-interests">
              <h3>Interests</h3>
              <ul>
                {audience.interests.map((interest) => (
                  <li
                    key={interest.label}
                    title={
                      interest.sub.map((s) => s.label).join(", ") || undefined
                    }
                  >
                    {interest.label}
                    <span>{percent(interest.share)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

/** Followers 12, 9, 6 and 3 months ago and now, as one line. */
function GrowthChart({
  points,
}: {
  points: { label: string; value: number }[];
}) {
  // Drawn at the width it is shown, so its text keeps the size of the text around it.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const height = 160;
  const pad = { top: 26, right: 34, bottom: 26, left: 34 };
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || max || 1;
  const x = (i: number) =>
    pad.left + (i * (width - pad.left - pad.right)) / (points.length - 1);
  const y = (v: number) =>
    pad.top + (1 - (v - min) / span) * (height - pad.top - pad.bottom);
  const line = points
    .map(
      (p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`,
    )
    .join(" ");
  const base = height - pad.bottom;
  const area = `${line} L${x(points.length - 1).toFixed(1)},${base} L${x(0).toFixed(1)},${base} Z`;
  const last = points.length - 1;
  return (
    <div ref={box} className="insight-growth">
      <svg
        className="insight-growth-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={points
          .map((p) => `${p.label}: ${compact(p.value)} followers`)
          .join(", ")}
      >
        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={base}
          y2={base}
          className="insight-axis"
        />
        <path d={area} className="insight-area" />
        <path d={line} className="insight-line" />
        {points.map((p, i) => (
          <g key={p.label}>
            <circle cx={x(i)} cy={y(p.value)} r={4} className="insight-dot">
              <title>{`${p.label}: ${p.value.toLocaleString("en-GB")} followers`}</title>
            </circle>
            {/* A wider, invisible target makes each point easy to hover. */}
            <circle cx={x(i)} cy={y(p.value)} r={14} className="insight-hit">
              <title>{`${p.label}: ${p.value.toLocaleString("en-GB")} followers`}</title>
            </circle>
            <text
              x={x(i)}
              y={height - 8}
              textAnchor="middle"
              className="insight-tick"
            >
              {p.label}
            </text>
          </g>
        ))}
        <text
          x={x(0)}
          y={y(points[0].value) - 10}
          textAnchor="middle"
          className="insight-value"
        >
          {compact(points[0].value)}
        </text>
        <text
          x={x(last)}
          y={y(points[last].value) - 10}
          textAnchor="middle"
          className="insight-value is-strong"
        >
          {compact(points[last].value)}
        </text>
      </svg>
    </div>
  );
}

export function GrowthPanel({
  profile,
  followers,
  latestPost,
  typicalViews,
}: {
  profile: CreatorEnrichment;
  followers: number | null;
  latestPost: string | null;
  /** The page's own typical views, so both panels show the same figure. */
  typicalViews: number | null;
}) {
  const past = [...profile.growth]
    .sort((a, b) => b.months - a.months)
    .filter((g): g is typeof g & { followers: number } => g.followers != null)
    .map((g) => ({ label: `${g.months} mo ago`, value: g.followers }));
  const now = profile.followers ?? followers;
  const points =
    now != null && past.length ? [...past, { label: "Now", value: now }] : [];
  const changes = profile.growth.filter(
    (g) => g.percent != null && [3, 6, 12].includes(g.months),
  );
  const video = profile.platform === "youtube" ? "Shorts share" : "Reels share";
  const facts = [
    profile.postsPerMonth != null && [
      "Posts per month",
      `${Number(profile.postsPerMonth.toFixed(1))}`,
    ],
    (latestPost ?? profile.lastPost) && [
      "Latest post",
      formatDate(latestPost ?? profile.lastPost),
    ],
    profile.lastReel &&
      formatDate(profile.lastReel) && [
        "Latest reel",
        formatDate(profile.lastReel),
      ],
    profile.videoShare != null &&
      profile.platform !== "tiktok" && [
        video,
        `${Math.round(profile.videoShare)}%`,
      ],
    typicalViews != null && ["Typical views", compact(typicalViews)],
  ].filter(Boolean) as [string, string][];
  if (!points.length && !facts.length) return null;
  return (
    <section className="profile-panel" aria-label="Growth and activity">
      <header>
        <h2>Growth and activity</h2>
        <span>Followers over the last 12 months</span>
      </header>
      {points.length > 1 && <GrowthChart points={points} />}
      {changes.length > 0 && (
        <ul className="insight-changes">
          {changes.map((g) => {
            const value = g.percent!;
            return (
              <li key={g.months}>
                <span>{g.months} months</span>
                <strong>
                  <Icon
                    name={value >= 0 ? "TrendingUp" : "TrendingDown"}
                    size={13}
                  />
                  {value > 0 ? "+" : ""}
                  {Number(value.toFixed(1))}%
                </strong>
              </li>
            );
          })}
        </ul>
      )}
      {facts.length > 0 && (
        <dl className="insight-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

const brandPage: Partial<Record<LookupPlatform, (handle: string) => string>> = {
  instagram: (handle) => `https://www.instagram.com/${handle}`,
  tiktok: (handle) => `https://www.tiktok.com/@${handle}`,
};

/** A brand account that belongs to the workspace's own brand, e.g. "catrice.cosmetics" for Catrice. */
function ownBrand(brand: string, workspace: string) {
  const name = workspace.toLowerCase().replace(/[^a-z0-9]/g, "");
  return (
    name.length >= 4 &&
    brand
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .includes(name)
  );
}

export function BrandsPanel({
  profile,
  workspace,
}: {
  profile: CreatorEnrichment;
  workspace: string;
}) {
  const brands = [...profile.brands].sort(
    (a, b) => Number(ownBrand(b, workspace)) - Number(ownBrand(a, workspace)),
  );
  const own = brands.filter((b) => ownBrand(b, workspace));
  const signals = [
    ["Has worked with brands", profile.partnerships.brandDeals],
    ["Uses paid partnership labels", profile.partnerships.paidPartnership],
    ["Promotes affiliate links", profile.partnerships.affiliateLinks],
    ["Sells own merchandise", profile.partnerships.merch],
  ].filter(([, value]) => value != null) as [string, boolean][];
  const link = brandPage[profile.platform];
  return (
    <section className="profile-panel" aria-label="Brand collaborations">
      <header>
        <h2>Brand collaborations</h2>
        <span>Detected from tags, captions and partnership labels</span>
      </header>
      {own.length > 0 && (
        <p className="insight-own">
          <Icon name="Sparkles" size={13} />
          Has already worked with {workspace}.
        </p>
      )}
      {brands.length ? (
        <div className="profile-signals">
          <ul>
            {brands.map((brand) => (
              <li
                key={brand}
                className={ownBrand(brand, workspace) ? "is-own" : undefined}
              >
                {link ? (
                  <a
                    href={link(brand)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    @{brand}
                  </a>
                ) : (
                  "@" + brand
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="profile-muted">
          No brand collaborations were found in this creator&apos;s recent
          content.
        </p>
      )}
      {profile.tagged.length > 0 && (
        <div className="profile-signals insight-interests">
          <h3>Tagged in posts</h3>
          <ul>
            {profile.tagged.map((account) => (
              <li key={account}>
                {link ? (
                  <a
                    href={link(account)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    @{account}
                  </a>
                ) : (
                  "@" + account
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {signals.length > 0 && (
        <ul className="insight-checks">
          {signals.map(([label, value]) => (
            <li key={label} className={value ? undefined : "is-off"}>
              <Icon name={value ? "Check" : "Circle"} size={13} />
              {label}
              <span>{value ? "Yes" : "No"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** What a full profile adds, shown before it is unlocked. */
export function InsightsPreview({ children }: { children: ReactNode }) {
  const items: [string, string][] = [
    ["UsersRound", "Where followers live, their age, gender and languages"],
    [
      "ShieldCheck",
      "Audience quality: genuine followers against mass followers and suspicious accounts",
    ],
    ["TrendingUp", "Follower growth over the last 12 months"],
    ["Briefcase", "Brands the creator has already worked with"],
    ["Mail", "A checked email address, phone and linked accounts"],
  ];
  return (
    <section
      className="profile-panel insight-preview"
      aria-label="Full profile"
    >
      <header>
        <h2>Audience and brand insights</h2>
        <span>Included in the full profile</span>
      </header>
      <div className="insight-preview-body">
        <ul className="insight-preview-list">
          {items.map(([icon, text]) => (
            <li key={text}>
              <Icon name={icon} size={14} />
              {text}
            </li>
          ))}
        </ul>
        <div className="insight-preview-ghost" aria-hidden="true">
          {[72, 46, 30, 18, 9].map((width) => (
            <span key={width} style={{ width: `${width}%` }} />
          ))}
        </div>
      </div>
      <div className="insight-preview-action">{children}</div>
    </section>
  );
}
