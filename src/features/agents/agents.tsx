"use client";
import { Card,CardHeader,TabBar,Textarea } from "@/components/ui";

import { DownloadCSV } from "@/lib/download";

import { Badge,Button,Empty,Icon,PageHead,Toggle } from "@/components/ui";
import { agents } from "@/lib/model";
import { useStore } from "@/lib/store";
import { useState } from "react";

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
          <span className="eyebrow">DUBME ORCHESTRATOR</span>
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
      <TabBar>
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
      </TabBar>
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
                  <div className="agent-card-top flex items-center justify-between mb-[21px]">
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
        <Card as="section">
          <CardHeader>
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
                  "dubme-decision-history.csv",
                  ["Time", "Agent", "Action", "Reason"],
                  logs.map((l) => [l.time, l.agent, l.action, l.reason]),
                )
              }
            >
              Export history
            </Button>
          </CardHeader>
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
        </Card>
      ) : (
        <div className="two-columns">
          <Card as="section" padding="default">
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
          </Card>
          <Card as="section" padding="default">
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
                  <Textarea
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
          </Card>
        </div>
      )}
    </>
  );
}
