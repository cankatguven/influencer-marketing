"use client";
import { useQueryState } from "@/hooks/use-navigation-state";

import { Button,ButtonLink,Input,TabBar } from "@/components/ui";

import { AvatarStack,Badge,Empty,Icon,PageHead } from "@/components/ui";
import { Select } from "@/components/ui/select";
import { useImagery } from "@/lib/imagery";
import { money } from "@/lib/model";
import { useStore } from "@/lib/store";
import Link from "next/link";


export function Campaigns() {
  const { campaigns, has } = useStore();
  const imagery = useImagery();
  const [filter, setFilter] = useQueryState("filter", "All campaigns", { values: ["All campaigns", "Draft", "Active", "Paused", "Completed", "Archived"] });
  const [search, setSearch] = useQueryState("q", "", { mode: "replace" });
  const [type, setType] = useQueryState("type", "All types", { values: ["All types", "Fixed", "Performance", "UGC"] });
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
            <ButtonLink variant="primary" href="/campaigns/new">
              <Icon name="Plus" size={16} />
              Create campaign
            </ButtonLink>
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
      <TabBar>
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
      </TabBar>
      <div className="toolbar">
        <div className="search-box">
          <Icon name="Search" size={16} />
          <Input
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
          <option>Performance</option>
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
                <img src={imagery.cover(c.cover)} alt={c.product} />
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
                    {c.publicInfo?.period ??
                      new Date(c.end).toLocaleDateString("en-GB", {
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      })}
                  </span>
                </div>
                {c.publicInfo ? (
                  <div className="campaign-card-footer">
                    <span>With {c.publicInfo.partners}</span>
                  </div>
                ) : (
                  <>
                    <div className="progress">
                      <span
                        style={{
                          width: `${c.participants.length ? Math.max(10, (c.participants.filter((p) => ["published", "paid"].includes(p.stage)).length / c.participants.length) * 100) : 5}%`,
                        }}
                      />
                    </div>
                    <div className="campaign-card-footer">
                      <AvatarStack
                        ids={c.participants.map((p) => p.creatorId)}
                      />
                      <span>{c.participants.length} creators</span>
                      <strong>{money(c.budget, c.currency)}</strong>
                    </div>
                  </>
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : type === "Performance" ? (
        <Empty
          title="No performance campaigns yet."
          description="Performance campaigns will appear here. Choose another type to see your current campaigns."
          icon="TrendingUp"
          action={
            <Button variant="secondary" onClick={() => setType("All types")}>
              Show all types
            </Button>
          }
        />
      ) : (
        <Empty
          title="Room for your next good idea."
          description="Create a campaign, or adjust your filters to find an existing one."
          icon="Megaphone"
          action={
            has("campaigns") && (
              <ButtonLink variant="primary" href="/campaigns/new">
                Create campaign
                <Icon name="Plus" size={16} />
              </ButtonLink>
            )
          }
        />
      )}
    </>
  );
}
