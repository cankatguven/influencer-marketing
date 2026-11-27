"use client";
import { Select } from "./select";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import {
  permissions,
  agents,
  uid,
  money,
  type Theme,
  type Tenant,
  type Member,
  type Permission,
  type Product,
} from "@/lib/model";
import {
  Icon,
  Button,
  Badge,
  Avatar,
  AvatarStack,
  PageHead,
  Field,
  Toggle,
  Modal,
  AIButton,
} from "./ui";
export const themes: {
  id: Theme;
  name: string;
  description: string;
}[] = [
  {
    id: "forest",
    name: "Quiet Forest",
    description: "Warm, grounded, considered.",
  },
  {
    id: "cobalt",
    name: "Open Sky",
    description: "Clear, confident, contemporary.",
  },
  {
    id: "iris",
    name: "Soft Iris",
    description: "Expressive, thoughtful, fresh.",
  },
  {
    id: "rose",
    name: "Modern Rose",
    description: "Warm, bold, a little playful.",
  },
  {
    id: "graphite",
    name: "Studio Mono",
    description: "Quietly precise. Always timeless.",
  },
];
const planList = [
  {
    name: "Starter",
    price: 149,
    seats: 3,
    credits: 500,
    description: "A thoughtful first step.",
    features: [
      "3 team members",
      "500 monthly AI credits",
      "Fixed-fee campaigns",
      "Creator portal & approvals",
    ],
  },
  {
    name: "Growth",
    price: 399,
    seats: 10,
    credits: 2000,
    description: "More room for good things.",
    features: [
      "10 team members",
      "2,000 monthly AI credits",
      "Fixed & UGC campaigns",
      "All AI assistants & reporting",
    ],
  },
  {
    name: "Scale",
    price: 899,
    seats: 30,
    credits: 6000,
    description: "Big ambition. Shared clarity.",
    features: [
      "30 team members",
      "6,000 monthly AI credits",
      "Custom permissions & themes",
      "Advanced brand workspaces",
    ],
  },
];
const permissionNames: Record<Permission, string> = {
  campaigns: "Create & manage campaigns",
  reviews: "Approve scripts & content",
  outreach: "Send invitations & messages",
  finance: "Approve creator payments",
  team: "Manage team & permissions",
  settings: "Edit brand, billing & AI settings",
};
const preset: Record<string, Permission[]> = {
  Admin: [...permissions],
  "Campaign manager": ["campaigns", "reviews", "outreach"],
  Reviewer: ["reviews"],
  Finance: ["finance"],
  Viewer: [],
  Custom: [],
};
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
  const [tab, setTab] = useState("Brand & products");
  const [name, setName] = useState(tenant.name);
  const [industry, setIndustry] = useState(tenant.industry);
  const [knowledge, setKnowledge] = useState(tenant.knowledge);
  const [member, setMember] = useState<Member | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState("");
  const [yearly, setYearly] = useState(false);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "billing") setTab("Plans & billing");
    if (t === "team") setTab("Team & access");
    if (t === "appearance") setTab("Appearance");
  }, []);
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
    const isNew = !tenant.members.some((m) => m.id === member.id);
    if (
      isNew &&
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
      isNew ? "Team member added" : "Permissions updated",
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
      <div className="tabs">
        {[
          "Brand & products",
          "Appearance",
          "Team & access",
          "Plans & billing",
          "Campaign preferences",
        ].map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Brand & products" ? (
        <div className="settings-columns">
          <section className="panel padded">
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
              <input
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
                <option>Technology</option>
                <option>Travel & hospitality</option>
              </Select>
            </Field>
            <Field
              label="Brand knowledge"
              hint="Voice, values, visual direction, product claims and things to avoid."
            >
              <textarea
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
                    <input
                      type="checkbox"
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
          </section>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3>Your product stories</h3>
                <p>The starting point for relevant ideas.</p>
              </div>
              <Button
                variant="secondary"
                icon="Plus"
                disabled={!has("settings")}
                onClick={() => {
                  setProduct({
                    id: uid(),
                    name: "",
                    category: "Skincare",
                    price: 0,
                    trend: 0,
                    description: "",
                  });
                  setError("");
                }}
              >
                Add product
              </Button>
            </div>
            {tenant.products.map((p) => (
              <div className="product-row" key={p.id}>
                <span className="product-mini">
                  <Icon name="Package" size={24} />
                </span>
                <div>
                  <strong>{p.name}</strong>
                  <span>
                    {p.category} · {money(p.price)}
                  </span>
                  <small>{p.description}</small>
                </div>
                <button
                  className="icon-btn"
                  disabled={!has("settings")}
                  aria-label={`Edit ${p.name}`}
                  onClick={() => {
                    setProduct({ ...p });
                    setError("");
                  }}
                >
                  <Icon name="Settings" size={16} />
                </button>
              </div>
            ))}
            <div className="knowledge-note">
              <Icon name="Sparkles" size={20} />
              <p>
                <strong>Better context. Better suggestions.</strong>Your
                catalogue connects product signals, campaign briefs and creator
                content. Every recommendation starts here.
              </p>
            </div>
          </section>
        </div>
      ) : tab === "Appearance" ? (
        <section className="panel padded">
          <div className="settings-section-title">
            <span className="small-icon lavender">
              <Icon name="Palette" size={20} />
            </span>
            <div>
              <h3>A little more you.</h3>
              <p>
                Your palette carries through every surface, chart and creator
                experience. Your other brands keep their own.
              </p>
            </div>
          </div>
          <div className="theme-grid">
            {themes.map((t) => (
              <button
                key={t.id}
                className={`theme-option ${tenant.theme === t.id ? "selected" : ""}`}
                aria-pressed={tenant.theme === t.id}
                disabled={!has("settings")}
                onClick={() => {
                  updateTenant({ theme: t.id });
                  toast(t.name + " applied to " + tenant.name + ".");
                }}
              >
                <div className={`theme-preview theme-${t.id}`}>
                  <div className="theme-preview-sidebar">
                    <span />
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="theme-preview-content">
                    <i />
                    <div />
                    <span />
                    <span />
                  </div>
                  <span className="theme-color">
                    {tenant.theme === t.id && <Icon name="Check" size={15} />}
                  </span>
                </div>
                <strong>{t.name}</strong>
                <p>{t.description}</p>
              </button>
            ))}
          </div>
          <div className="section-divider" />
          <h3>Find your type.</h3>
          <p className="muted">
            Small typographic details. A different feeling.
          </p>
          <div className="font-options">
            {[
              {
                id: "inter",
                name: "Inter",
                sample: "Clear & considered",
                font: "Inter Variable",
              },
              {
                id: "manrope",
                name: "Manrope",
                sample: "Warm & contemporary",
                font: "Manrope Variable",
              },
              {
                id: "editorial",
                name: "Editorial",
                sample: "A little more character",
                font: "Newsreader Variable",
              },
            ].map((f) => (
              <button
                key={f.id}
                className={tenant.font === f.id ? "selected" : ""}
                disabled={!has("settings")}
                onClick={() => updateTenant({ font: f.id })}
              >
                <span style={{ fontFamily: f.font }}>Aa</span>
                <strong>{f.name}</strong>
                <small>{f.sample}</small>
                {tenant.font === f.id && <Icon name="CheckCircle2" size={17} />}
              </button>
            ))}
          </div>
          <div className="appearance-live-preview">
            <span className="eyebrow">YOUR BRAND, IN CONTEXT</span>
            <h2>
              Good things happen
              <br />
              when the right people meet.
            </h2>
            <p>{tenant.name} · Thoughtfully connected.</p>
            <Button disabled>
              Let’s make it happen
              <Icon name="ArrowUpRight" size={16} />
            </Button>
          </div>
        </section>
      ) : tab === "Team & access" ? (
        <>
          <div className="team-banner">
            <div>
              <h3>The right people. The right access.</h3>
              <p>
                Give each teammate the permissions they need to do their best
                work.
              </p>
            </div>
            <Button
              icon="Plus"
              disabled={!has("team")}
              onClick={() => {
                setMember({
                  id: uid(),
                  name: "",
                  email: "",
                  role: "Campaign manager",
                  permissions: [...preset["Campaign manager"]],
                  active: true,
                });
                setError("");
              }}
            >
              Add team member
            </Button>
          </div>
          <div className="panel table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Team member</th>
                  <th>Role</th>
                  <th>Access</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tenant.members.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div className="creator-table-name">
                        <Avatar name={m.name} size={38} />
                        <span>
                          <strong>
                            {m.name}
                            {state.memberId === m.id && (
                              <small className="inline-you">You</small>
                            )}
                          </strong>
                          <small>{m.email}</small>
                        </span>
                      </div>
                    </td>
                    <td>{m.role}</td>
                    <td>
                      <div className="permission-badges">
                        {m.permissions.length === 6 ? (
                          <Badge>Full workspace access</Badge>
                        ) : m.permissions.length ? (
                          m.permissions.map((p) => <Badge key={p}>{p}</Badge>)
                        ) : (
                          <Badge>View only</Badge>
                        )}
                      </div>
                    </td>
                    <td>
                      <Badge tone={m.active ? "green" : "neutral"} dot>
                        {m.active ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td>
                      {m.id !== "owner" && (
                        <div className="inline">
                          <button
                            className="text-link"
                            disabled={!has("team")}
                            onClick={() => {
                              setMember(structuredClone(m));
                              setError("");
                            }}
                          >
                            Edit
                          </button>
                          <Toggle
                            checked={m.active}
                            label={`${m.name} active`}
                            disabled={!has("team") || m.id === state.memberId}
                            onChange={() => {
                              updateTenant(
                                {
                                  members: tenant.members.map((v) =>
                                    v.id === m.id
                                      ? { ...v, active: !v.active }
                                      : v,
                                  ),
                                },
                                "team",
                              );
                              log(
                                "Access control",
                                m.active
                                  ? "Member deactivated"
                                  : "Member activated",
                                m.name,
                              );
                            }}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="demo-note">
            <Icon name="Eye" size={18} />
            <p>
              Preview employee access using the profile menu at the bottom of
              the sidebar. A viewer can explore; a reviewer can approve content;
              finance can record payments. These are presentation controls, not
              production authentication.
            </p>
          </div>
        </>
      ) : tab === "Plans & billing" ? (
        <>
          <div className="billing-top">
            <div>
              <h2>A plan for your next chapter.</h2>
              <p className="muted">
                Your current plan: <strong>{tenant.plan}</strong> ·{" "}
                {tenant.credits.toLocaleString()} AI credits available
              </p>
            </div>
            <div className="billing-cycle">
              <button
                className={!yearly ? "selected" : ""}
                onClick={() => setYearly(false)}
              >
                Monthly
              </button>
              <button
                className={yearly ? "selected" : ""}
                onClick={() => setYearly(true)}
              >
                Yearly <Badge tone="green">Save 20%</Badge>
              </button>
            </div>
          </div>
          <div className="plans-grid">
            {planList.map((p) => (
              <div
                key={p.name}
                className={`plan-option ${p.name === "Growth" ? "recommended" : ""}`}
              >
                <div className="inline justify-between">
                  <h3>{p.name}</h3>
                  {tenant.plan === p.name ? (
                    <Badge tone="green">Current plan</Badge>
                  ) : p.name === "Growth" ? (
                    <Badge tone="purple">A little more room</Badge>
                  ) : null}
                </div>
                <p>{p.description}</p>
                <div className="plan-price">
                  €{Math.round(p.price * (yearly ? 0.8 : 1))}
                  <span>/ month</span>
                </div>
                <small>
                  {yearly
                    ? `€${Math.round(p.price * 0.8) * 12} billed yearly`
                    : "Billed monthly"}{" "}
                  · illustrative pricing
                </small>
                <Button
                  variant={p.name === "Growth" ? "primary" : "secondary"}
                  className="full-width"
                  disabled={
                    !has("settings") ||
                    tenant.plan === p.name ||
                    tenant.members.filter((m) => m.active).length > p.seats
                  }
                  onClick={() => setPlan(p.name)}
                >
                  {tenant.plan === p.name
                    ? "Your current plan"
                    : tenant.members.filter((m) => m.active).length > p.seats
                      ? "More active seats than this plan"
                      : `Choose ${p.name}`}
                </Button>
                <div className="plan-features">
                  {p.features.map((f) => (
                    <span key={f}>
                      <Icon name="Check" size={15} />
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="usage-card panel padded">
            <div>
              <h3>A little visibility into your usage</h3>
              <p className="muted">
                AI runs use 5 credits. Your available balance updates as you
                work.
              </p>
            </div>
            <div>
              <strong>{tenant.credits.toLocaleString()}</strong>
              <span>AI credits available</span>
            </div>
            <div>
              <strong>
                {tenant.members.filter((m) => m.active).length}/
                {planList.find((p) => p.name === tenant.plan)?.seats || 10}
              </strong>
              <span>Active team seats</span>
            </div>
          </div>
          <div className="demo-note">
            <Icon name="Info" size={18} />
            <p>
              Plans and prices are illustrative. Changing plans updates this
              demo workspace and its credits. No payment information is
              collected and no subscription is charged.
            </p>
          </div>
        </>
      ) : (
        <section className="panel padded">
          <div className="settings-section-title">
            <span className="small-icon peach">
              <Icon name="SlidersHorizontal" size={21} />
            </span>
            <div>
              <h3>Keep your workspace focused.</h3>
              <p>
                Only the campaign formats you use will appear when creating a
                campaign.
              </p>
            </div>
          </div>
          {(["Fixed", "UGC"] as const).map((t) => (
            <div className="preference-row" key={t}>
              <span className="small-icon mint">
                <Icon
                  name={t === "Fixed" ? "Megaphone" : "Clapperboard"}
                  size={21}
                />
              </span>
              <div>
                <strong>
                  {t === "Fixed" ? "Fixed-fee campaigns" : "UGC campaigns"}
                </strong>
                <p>
                  {t === "Fixed"
                    ? "Creators publish to their own channels. Clear fees and deliverables agreed up front."
                    : "Creators deliver approved assets for your brand. A public post is not required."}
                </p>
              </div>
              <Toggle
                checked={tenant.types.includes(t)}
                label={`${t} campaigns enabled`}
                disabled={
                  !has("settings") ||
                  (tenant.types.length === 1 && tenant.types.includes(t))
                }
                onChange={() => {
                  updateTenant({
                    types: tenant.types.includes(t)
                      ? tenant.types.filter((v) => v !== t)
                      : [...tenant.types, t],
                  });
                  toast(
                    "Campaign preferences updated. Existing campaigns are preserved.",
                  );
                }}
              />
            </div>
          ))}
          <div className="demo-note">
            <Icon name="Info" size={18} />
            <p>
              At least one campaign format stays enabled. Performance and
              affiliate campaigns are outside this demo’s primary workflow.
            </p>
          </div>
        </section>
      )}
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
                <input
                  value={member.name}
                  onChange={(e) =>
                    setMember({ ...member, name: e.target.value })
                  }
                />
              </Field>
              <Field label="Work email">
                <input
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
            <div className="permissions-list">
              {permissions.map((p) => (
                <label className="checkbox-label" key={p}>
                  <input
                    type="checkbox"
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
        open={!!product}
        onClose={() => setProduct(null)}
        title="Give your product a little context."
      >
        {product && (
          <>
            <Field label="Product name">
              <input
                value={product.name}
                onChange={(e) =>
                  setProduct({ ...product, name: e.target.value })
                }
              />
            </Field>
            <div className="form-grid">
              <Field label="Category">
                <input
                  value={product.category}
                  onChange={(e) =>
                    setProduct({ ...product, category: e.target.value })
                  }
                />
              </Field>
              <Field label="Retail price (EUR)">
                <input
                  type="number"
                  min="0"
                  value={product.price}
                  onChange={(e) =>
                    setProduct({ ...product, price: Number(e.target.value) })
                  }
                />
              </Field>
            </div>
            <Field label="Product facts & approved claims">
              <textarea
                rows={4}
                value={product.description}
                onChange={(e) =>
                  setProduct({ ...product, description: e.target.value })
                }
              />
            </Field>
            {error && <p className="form-error">{error}</p>}
            <div className="dialog-actions">
              <Button variant="secondary" onClick={() => setProduct(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (
                    !product.name.trim() ||
                    !product.category.trim() ||
                    product.description.trim().length < 10 ||
                    !Number.isFinite(product.price) ||
                    product.price < 0
                  ) {
                    setError(
                      "Add a name, category, valid price and at least 10 characters of product context.",
                    );
                    return;
                  }
                  updateTenant({
                    products: tenant.products.some((p) => p.id === product.id)
                      ? tenant.products.map((p) =>
                          p.id === product.id ? product : p,
                        )
                      : [...tenant.products, product],
                  });
                  setProduct(null);
                  toast("Product catalogue updated.");
                }}
              >
                Save product
              </Button>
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
export function Onboarding() {
  const { transact, toast } = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [person, setPerson] = useState("");
  const [industry, setIndustry] = useState("Beauty & wellness");
  const [theme, setTheme] = useState<Theme>("forest");
  const [plan, setPlan] = useState("Growth");
  const [types, setTypes] = useState<("Fixed" | "UGC")[]>(["Fixed"]);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  function advance() {
    if (
      step === 0 &&
      (!name.trim() ||
        !person.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      setError("Add your name, brand name and a valid work email.");
      return;
    }
    setError("");
    setStep(step + 1);
  }
  function create() {
    if (!agreed || done) return;
    const id = uid();
    const p = planList.find((p) => p.name === plan)!;
    const tenant: Tenant = {
      id,
      name: name.trim(),
      initials: name.trim().slice(0, 1),
      industry,
      theme,
      font: "inter",
      plan,
      credits: p.credits,
      types,
      members: [
        {
          id: "owner",
          name: person.trim(),
          email,
          role: "Owner",
          permissions: [...permissions],
          active: true,
        },
      ],
      products: [],
      knowledge: `${name} is a ${industry.toLowerCase()} brand. Use a warm and authentic voice. Disclose paid partnerships. Avoid unsupported product claims.`,
      markets: ["United Kingdom"],
      shortlist: [],
      agents: Object.fromEntries(agents.map((a) => [a.id, true])),
      ruleVersion: 1,
      ruleDismissed: false,
    };
    transact((s) => {
      s.tenants.push(tenant);
      s.activeTenant = id;
      s.memberId = "owner";
      s.mode = "brand";
    });
    setDone(true);
    toast("Your workspace is ready. Add your products to begin.");
    router.push("/settings");
  }
  return (
    <div className={`onboarding theme-${theme}`}>
      <aside className="onboarding-story">
        <Link href="/" className="brand">
          <span className="brand-symbol">f</span>
          <span>forma.</span>
        </Link>
        <div>
          <span className="eyebrow">A BETTER KIND OF INFLUENCE</span>
          <h1>
            Good people.
            <br />
            Shared ambition.
            <br />
            <em>Great things.</em>
          </h1>
          <p>
            Your brand’s next chapter starts with the right connections. Let’s
            make room for them.
          </p>
          <div className="onboarding-people">
            <AvatarStack ids={["maya", "sofia", "emma", "james"]} />
            <span>
              A little more human.
              <br />
              <strong>A lot more connected.</strong>
            </span>
          </div>
        </div>
        <small>One workspace. Your people. Every next step.</small>
      </aside>
      <main className="onboarding-form">
        <Link href="/" className="back-link">
          <Icon name="ArrowLeft" size={15} />
          Back to demo workspace
        </Link>
        <div className="onboarding-steps">
          {["Your brand", "Your way", "Your plan"].map((s, i) => (
            <span key={s} className={step >= i ? "active" : ""}>
              <b>{i + 1}</b>
              {s}
            </span>
          ))}
        </div>
        <h2>
          {step === 0
            ? "Let’s get to know your brand."
            : step === 1
              ? "Make yourself at home."
              : "Choose room to grow."}
        </h2>
        <p className="muted">
          {step === 0
            ? "A few essentials. Then the good things begin."
            : step === 1
              ? "A workspace that looks and works like you."
              : "Create your demo subscription. No card or payment required."}
        </p>
        {step === 0 ? (
          <>
            <Field label="Your full name">
              <input
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                placeholder="Alex Morgan"
              />
            </Field>
            <Field label="Work email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@yourbrand.com"
              />
            </Field>
            <Field label="Brand name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your next great brand"
              />
            </Field>
            <Field label="Industry">
              <Select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              >
                <option>Beauty & wellness</option>
                <option>Fashion & lifestyle</option>
                <option>Food & beverage</option>
                <option>Technology</option>
                <option>Travel & hospitality</option>
              </Select>
            </Field>
          </>
        ) : step === 1 ? (
          <>
            <Field label="A visual personality">
              <div className="onboarding-themes">
                {themes.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    className={`theme-${t.id} ${theme === t.id ? "selected" : ""}`}
                    aria-pressed={theme === t.id}
                  >
                    <span>
                      {theme === t.id && <Icon name="Check" size={17} />}
                    </span>
                    <strong>{t.name}</strong>
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Your campaign formats">
              <div className="permissions-list">
                {(["Fixed", "UGC"] as const).map((t) => (
                  <label key={t} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={types.includes(t)}
                      disabled={types.length === 1 && types.includes(t)}
                      onChange={() =>
                        setTypes(
                          types.includes(t)
                            ? types.filter((v) => v !== t)
                            : [...types, t],
                        )
                      }
                    />
                    {t === "Fixed"
                      ? "Fixed-fee collaborations"
                      : "UGC content creation"}
                  </label>
                ))}
              </div>
            </Field>
          </>
        ) : (
          <>
            <div className="onboarding-plans">
              {planList.map((p) => (
                <button
                  key={p.name}
                  onClick={() => setPlan(p.name)}
                  className={plan === p.name ? "selected" : ""}
                >
                  <span className="radio-mark" />
                  <div>
                    <strong>{p.name}</strong>
                    <small>
                      {p.seats} seats · {p.credits.toLocaleString()} AI credits
                    </small>
                  </div>
                  <b>
                    €{p.price}
                    <small>/mo</small>
                  </b>
                </button>
              ))}
            </div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <span>
                I understand this is a presentation workspace with a simulated
                subscription. No billing or external account is created.
              </span>
            </label>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="wizard-actions">
          {step > 0 ? (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 2 ? (
            <Button onClick={advance}>
              Continue
              <Icon name="ArrowRight" size={16} />
            </Button>
          ) : (
            <Button disabled={!agreed || done} onClick={create}>
              Create my workspace
              <Icon name="ArrowUpRight" size={16} />
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
