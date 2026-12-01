"use client";
import { useQueryState } from "@/hooks/use-navigation-state";

import {
Card,
Checkbox,
Input,
Tabs,
Textarea,
Toggle
} from "@/components/ui";

import {
Button,
ButtonLink,
Field,
Icon,
Modal,
PageHead
} from "@/components/ui";
import { Select } from "@/components/ui/select";
import {
permissions,
type Member,
} from "@/lib/model";
import { useStore } from "@/lib/store";
import { useState } from "react";

import {
permissionNames,
planList,
preset
} from "@/features/settings/config";
export function Settings() {
  const {
    tenant,
    state,
    updateTenant,
    has,
    transact,
    log,
    toast,
    runAI,
    busy,
  } = useStore();
  const settingsTabs: Record<string, string> = { brand: "Brand", appearance: "Appearance", team: "Team & access", billing: "Plans & billing", campaigns: "Campaign preferences" };
  const [tabKey, setTabKey] = useQueryState("tab", "brand", { values: Object.keys(settingsTabs) });
  const tab = settingsTabs[tabKey];
  const setTab = (value: string) => setTabKey(Object.keys(settingsTabs).find((key) => settingsTabs[key] === value) || "brand");
  const [name, setName] = useState(tenant.name);
  const [industry, setIndustry] = useState(tenant.industry);
  const [knowledge, setKnowledge] = useState(tenant.knowledge);
  const [member, setMember] = useState<Member | null>(null);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState("");
  const [yearly, setYearly] = useState(false);
  function saveMember() {
    if (!member) return;
    if (
      !member.name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email)
    ) {
      setError("Enter a name and a valid email address.");
      return;
    }
    if (
      tenant.members.some(
        (m) =>
          m.id !== member.id &&
          m.email.toLowerCase() === member.email.toLowerCase(),
      )
    ) {
      setError("A team member with this email already exists.");
      return;
    }
    const existing = tenant.members.find((m) => m.id === member.id);
    const isNew = !existing;
    const reactivating = !!existing && !existing.active && member.active;
    if (
      (isNew || reactivating) &&
      tenant.members.filter((m) => m.active).length >=
        (planList.find((p) => p.name === tenant.plan)?.seats || 10)
    ) {
      setError(
        "Your plan’s active seat limit has been reached. Upgrade your plan or deactivate a seat.",
      );
      return;
    }
    updateTenant(
      {
        members: isNew
          ? [...tenant.members, member]
          : tenant.members.map((m) => (m.id === member.id ? member : m)),
      },
      "team",
    );
    log(
      "Access control",
      isNew
        ? "Team member added"
        : existing.active !== member.active
          ? member.active
            ? "Member activated"
            : "Member deactivated"
          : "Permissions updated",
      `${member.name} · ${member.role}`,
    );
    setMember(null);
    setError("");
    toast("Team access saved. Use the profile menu to preview this role.");
  }
  return (
    <>
      <PageHead
        eyebrow="MAKE ROOM FOR YOUR WAY OF WORKING"
        title="Your workspace. Your way."
        description="A little brand personality. The right people. A setup that fits."
      />
      <Tabs
        label="Workspace settings"
        value={tab}
        onValueChange={setTab}
        options={[
          "Brand",
          "Appearance",
          "Team & access",
          "Plans & billing",
          "Campaign preferences",
        ]}
      />
      {tab === "Brand" ? (
        <div className="settings-columns">
          <Card as="section" padding="default">
            <div className="settings-section-title">
              <span className="small-icon mint">
                <Icon name="Building2" size={20} />
              </span>
              <div>
                <h3>The heart of your brand</h3>
                <p>Shared context for every campaign and assistant.</p>
              </div>
            </div>
            <Field label="Brand name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                readOnly={!has("settings")}
              />
            </Field>
            <Field label="Industry">
              <Select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                disabled={!has("settings")}
              >
                <option>Beauty & wellness</option>
                <option>Fashion & lifestyle</option>
                <option>Food & beverage</option>
                <option>Sports & fitness</option>
                <option>Technology & electronics</option>
                <option>Travel & hospitality</option>
                <option>Something else</option>
              </Select>
            </Field>
            <Field
              label="Brand knowledge"
              hint="Voice, values, visual direction, product claims and things to avoid."
            >
              <Textarea
                rows={7}
                value={knowledge}
                onChange={(e) => setKnowledge(e.target.value)}
                readOnly={!has("settings")}
              />
            </Field>
            <Field label="Operating markets">
              <div className="market-checkboxes">
                {[
                  "United Kingdom",
                  "Germany",
                  "France",
                  "Türkiye",
                  "United States",
                ].map((m) => (
                  <label className="checkbox-label" key={m}>
                    <Checkbox
                      checked={tenant.markets.includes(m)}
                      disabled={
                        !has("settings") ||
                        (tenant.markets.length === 1 &&
                          tenant.markets.includes(m))
                      }
                      onChange={() =>
                        updateTenant({
                          markets: tenant.markets.includes(m)
                            ? tenant.markets.filter((v) => v !== m)
                            : [...tenant.markets, m],
                        })
                      }
                    />
                    {m}
                  </label>
                ))}
              </div>
            </Field>
            <Button
              disabled={
                !has("settings") || !name.trim() || knowledge.trim().length < 20
              }
              icon="Check"
              onClick={() => {
                updateTenant({
                  name: name.trim(),
                  initials: name.trim().slice(0, 1),
                  industry,
                  knowledge,
                });
                log("Brand knowledge", "Knowledge base updated", name);
                toast(
                  "Brand knowledge saved. Future AI drafts will use this context.",
                );
              }}
            >
              Save brand details
            </Button>
          </Card>
          <Card as="section" padding="default" className="catalogue-link">
            <div className="settings-section-title">
              <span className="small-icon mint">
                <Icon name="Package" size={20} />
              </span>
              <div>
                <h3>Your products</h3>
                <p>
                  {tenant.products.length === 1
                    ? "1 product in your catalogue."
                    : `${tenant.products.length} products in your catalogue.`}
                </p>
              </div>
            </div>
            <p>
              Add, edit and plan campaigns around your products from the
              Products page.
            </p>
            <ButtonLink variant="secondary" href="/products">
              Open products
              <Icon name="ArrowRight" size={16} />
            </ButtonLink>
          </Card>
        </div>
      ) : tab === "Appearance" ? <AppearanceSettings /> : tab === "Team & access" ? <TeamSettings setMember={setMember} setError={setError} /> : tab === "Plans & billing" ? <BillingSettings yearly={yearly} setYearly={setYearly} setPlan={setPlan} /> : <CampaignPreferences />}
      <Modal
        open={!!member}
        onClose={() => setMember(null)}
        title={
          member && tenant.members.some((m) => m.id === member.id)
            ? "Refine their role."
            : "Make room for someone great."
        }
        description="Create a demo employee account and decide what they can do."
      >
        {member && (
          <>
            <div className="form-grid">
              <Field label="Full name">
                <Input
                  value={member.name}
                  onChange={(e) =>
                    setMember({ ...member, name: e.target.value })
                  }
                />
              </Field>
              <Field label="Work email">
                <Input
                  type="email"
                  value={member.email}
                  onChange={(e) =>
                    setMember({ ...member, email: e.target.value })
                  }
                />
              </Field>
            </div>
            <Field label="Role preset">
              <Select
                value={member.role}
                onChange={(e) =>
                  setMember({
                    ...member,
                    role: e.target.value,
                    permissions: [...preset[e.target.value]],
                  })
                }
              >
                {Object.keys(preset).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            </Field>
            <div className="permissions-list flex flex-col gap-[15px] bg-surface-soft border border-solid border-line rounded-sm p-[20px]">
              {permissions.map((p) => (
                <label className="checkbox-label" key={p}>
                  <Checkbox
                    checked={member.permissions.includes(p)}
                    onChange={() =>
                      setMember({
                        ...member,
                        role: "Custom",
                        permissions: member.permissions.includes(p)
                          ? member.permissions.filter((v) => v !== p)
                          : [...member.permissions, p],
                      })
                    }
                  />
                  <span>{permissionNames[p]}</span>
                </label>
              ))}
            </div>
            {tenant.members.some((m) => m.id === member.id) &&
              member.id !== "owner" && (
                <div className="member-status">
                  <div>
                    <strong>
                      {member.active ? "Account active" : "Account deactivated"}
                    </strong>
                    <small>
                      {member.id === state.memberId
                        ? "You can’t deactivate the account you’re using."
                        : "Deactivated members keep their history but can’t open the workspace or use a seat."}
                    </small>
                  </div>
                  <Toggle
                    checked={member.active}
                    label="Member active"
                    disabled={member.id === state.memberId}
                    onChange={(active) => setMember({ ...member, active })}
                  />
                </div>
              )}
            <p className="source-note">
              Every active member can view the workspace. Action permissions are
              granted individually.
            </p>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <Button variant="secondary" onClick={() => setMember(null)}>
                Cancel
              </Button>
              <Button onClick={saveMember}>Save team member</Button>
            </div>
          </>
        )}
      </Modal>
      <Modal
        open={!!plan}
        onClose={() => setPlan("")}
        title={`A little more room with ${plan}.`}
        description="This simulates a subscription change. Your existing campaigns and history stay connected."
      >
        <div className="review-summary">
          <div>
            <span>Plan</span>
            <strong>{plan}</strong>
          </div>
          <div>
            <span>Billing cycle</span>
            <strong>{yearly ? "Yearly" : "Monthly"}</strong>
          </div>
          <div>
            <span>Credits included</span>
            <strong>
              {planList.find((p) => p.name === plan)?.credits.toLocaleString()}
            </strong>
          </div>
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setPlan("")}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const p = planList.find((p) => p.name === plan)!;
              updateTenant({ plan: p.name, credits: p.credits });
              log(
                "Billing",
                "Subscription changed",
                `${p.name} · ${yearly ? "yearly" : "monthly"} demo plan`,
              );
              setPlan("");
              toast("Demo subscription updated. Your new credits are ready.");
            }}
          >
            Confirm demo subscription
          </Button>
        </div>
      </Modal>
    </>
  );
}

import { AppearanceSettings } from "./appearance-settings";

import { TeamSettings } from "./team-settings";

import { BillingSettings } from "./billing-settings";

import { CampaignPreferences } from "./campaign-preferences";
