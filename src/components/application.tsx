"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { StoreProvider, useStore } from "@/lib/store";
import { creators } from "@/lib/model";
import { Avatar, Badge, Button, Icon, Modal } from "./ui";
import { Dashboard, Intelligence, Agents } from "./overview";
import { Creators } from "./creators";
import { Campaigns, CampaignDetail, CampaignWizard } from "./campaigns";
import { Inbox, Content, Payments } from "./operations";
import { Settings, Onboarding } from "./settings";
import { CreatorPortal } from "./creator-portal";
const navigation = [
  { path: "/", label: "Overview", icon: "LayoutDashboard" },
  { path: "/intelligence", label: "Intelligence", icon: "Sparkles" },
  { path: "/campaigns", label: "Campaigns", icon: "Megaphone" },
  { path: "/creators", label: "Creators", icon: "UsersRound" },
  { path: "/inbox", label: "Messages", icon: "MessageSquare" },
  { path: "/content", label: "Content review", icon: "Clapperboard" },
  { path: "/payments", label: "Payments", icon: "Wallet" },
  { path: "/agents", label: "AI studio", icon: "ChartNoAxesCombined" },
];
export function Application() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
function Shell() {
  const { state, tenant, campaigns, ready, transact, notice, reset, busy } =
    useStore();
  const path = usePathname();
  const router = useRouter();
  const [workspaceMenu, setWorkspaceMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [guide, setGuide] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [notifications, setNotifications] = useState(false);
  const [roleMenu, setRoleMenu] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const reviewCount = campaigns
    .flatMap((c) => c.participants)
    .filter((p) => p.stage.endsWith("_review")).length;
  const pageName = path.startsWith("/settings")
    ? "Settings"
    : navigation.find((n) => n.path !== "/" && path.startsWith(n.path))
        ?.label || "Overview";
  useEffect(() => {
    setMobile(false);
    setWorkspaceMenu(false);
    setRoleMenu(false);
    window.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (
      (path === "/creator" || path.startsWith("/creator/")) &&
      state.mode !== "creator"
    )
      transact((s) => {
        s.mode = "creator";
      });
    else if (
      !(path === "/creator" || path.startsWith("/creator/")) &&
      state.mode === "creator"
    )
      transact((s) => {
        s.mode = "brand";
      });
  }, [path, state.mode, ready]);
  function navigate(url: string) {
    router.push(url);
    setSearch(false);
    setNotifications(false);
    setGuide(false);
  }
  const activeMember =
    tenant.members.find((m) => m.id === state.memberId) || tenant.members[0];
  if (!ready)
    return (
      <div className="boot">
        <span className="brand-symbol">f</span>
        <span>
          Making room for great things<span className="dots">…</span>
        </span>
      </div>
    );
  const content =
    path === "/onboarding" ? (
      <Onboarding />
    ) : path === "/creator" || path.startsWith("/creator/") ? (
      <CreatorPortal />
    ) : path === "/campaigns/new" ? (
      <CampaignWizard />
    ) : path.startsWith("/campaigns/") ? (
      <CampaignDetail id={path.split("/")[2]} />
    ) : path === "/campaigns" ? (
      <Campaigns />
    ) : path === "/creators" ? (
      <Creators />
    ) : path === "/intelligence" ? (
      <Intelligence />
    ) : path === "/inbox" ? (
      <Inbox />
    ) : path === "/content" ? (
      <Content />
    ) : path === "/payments" ? (
      <Payments />
    ) : path === "/agents" ? (
      <Agents />
    ) : path === "/settings" ? (
      <Settings />
    ) : path === "/" ? (
      <Dashboard />
    ) : (
      <div className="empty">
        <h1>This page has moved.</h1>
        <Link href="/" className="btn btn-primary">
          Back to overview
        </Link>
      </div>
    );
  return (
    <div className={`app theme-${tenant.theme} font-${tenant.font}`}>
      {path === "/creator" ||
      path.startsWith("/creator/") ||
      path === "/onboarding" ? (
        <>{content}</>
      ) : (
        <>
          {mobile && (
            <button
              className="sidebar-backdrop"
              aria-label="Close navigation"
              onClick={() => setMobile(false)}
            />
          )}
          <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
            <Link href="/" className="brand">
              <span className="brand-symbol">f</span>
              <span>
                forma<span className="brand-period">.</span>
              </span>
            </Link>
            <div className="workspace-switch-wrap">
              <button
                className="workspace-switch"
                onClick={() => setWorkspaceMenu(!workspaceMenu)}
                aria-expanded={workspaceMenu}
              >
                <span className="workspace-icon">{tenant.initials}</span>
                <span>
                  <strong>{tenant.name}</strong>
                  <small>Brand workspace</small>
                </span>
                <Icon name="ChevronsUpDown" size={15} />
              </button>
              {workspaceMenu && (
                <div className="popover workspace-popover">
                  <span className="popover-label">YOUR WORKSPACES</span>
                  {state.tenants.map((t) => (
                    <button
                      key={t.id}
                      disabled={!!busy}
                      onClick={() => {
                        transact((s) => {
                          s.activeTenant = t.id;
                          s.memberId = "owner";
                        });
                        setWorkspaceMenu(false);
                        router.push("/");
                      }}
                    >
                      <span className={`workspace-icon theme-${t.theme}`}>
                        {t.initials}
                      </span>
                      <span>{t.name}</span>
                      {tenant.id === t.id && <Icon name="Check" size={16} />}
                    </button>
                  ))}
                  <Link href="/onboarding">
                    <Icon name="Plus" size={17} /> Create a workspace
                  </Link>
                </div>
              )}
            </div>
            <div className="nav-label">WORKSPACE</div>
            <nav aria-label="Main navigation">
              {navigation.map((n, i) => (
                <Link
                  key={n.path}
                  href={n.path}
                  className={`nav-item ${path === n.path || (n.path !== "/" && path.startsWith(n.path)) ? "active" : ""} ${i === 6 ? "nav-spaced" : ""}`}
                >
                  <Icon name={n.icon} size={19} />
                  <span>{n.label}</span>
                  {n.path === "/intelligence" && (
                    <span className="new-tag">NEW</span>
                  )}
                  {n.path === "/content" && reviewCount > 0 && (
                    <span className="nav-count">{reviewCount}</span>
                  )}
                </Link>
              ))}
            </nav>
            <div className="sidebar-bottom">
              <div className="plan-card">
                <div>
                  <span className="plan-icon">
                    <Icon name="Sparkles" size={16} />
                  </span>
                  <strong>A little AI goes a long way</strong>
                </div>
                <p>
                  <b>{tenant.credits.toLocaleString()}</b> credits available
                </p>
                <div className="progress">
                  <span
                    style={{ width: `${Math.min(100, tenant.credits / 20)}%` }}
                  />
                </div>
                <Link href="/settings?tab=billing">
                  {tenant.plan} plan <Icon name="ArrowUpRight" size={14} />
                </Link>
              </div>
              <Link
                href="/settings"
                className={`nav-item ${path === "/settings" ? "active" : ""}`}
              >
                <Icon name="Settings" size={18} />
                Settings
              </Link>
              <button className="nav-item" onClick={() => setGuide(true)}>
                <Icon name="HelpCircle" size={18} />
                Presentation guide <Icon name="ArrowUpRight" size={14} />
              </button>
              <div className="sidebar-user">
                <Avatar name={activeMember.name} size={33} />
                <span>
                  <strong>{activeMember.name}</strong>
                  <small>{activeMember.role}</small>
                </span>
                <button
                  className="icon-btn"
                  aria-label="Switch demo role"
                  onClick={() => setRoleMenu(!roleMenu)}
                >
                  <Icon name="MoreHorizontal" />
                </button>
                {roleMenu && (
                  <div className="popover role-popover">
                    <span className="popover-label">
                      PREVIEW AS TEAM MEMBER
                    </span>
                    {tenant.members
                      .filter((m) => m.active)
                      .map((m) => (
                        <button
                          key={m.id}
                          onClick={() => {
                            transact((s) => {
                              s.memberId = m.id;
                            });
                            setRoleMenu(false);
                            router.push("/");
                          }}
                        >
                          <span>
                            <strong>{m.name}</strong>
                            <small>{m.role}</small>
                          </span>
                          {state.memberId === m.id && (
                            <Icon name="Check" size={16} />
                          )}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
          <div className="workspace-main">
            <header className="topbar">
              <div className="breadcrumbs">
                <button
                  className="icon-btn mobile-menu"
                  onClick={() => setMobile(true)}
                  aria-label="Open navigation"
                >
                  <Icon name="Menu" />
                </button>
                <span>{tenant.name}</span>
                <Icon name="ChevronRight" size={13} />
                <strong>{pageName}</strong>
              </div>
              <div className="topbar-actions">
                <Badge tone="neutral" dot>
                  Demo workspace
                </Badge>
                <button
                  className="search-trigger"
                  onClick={() => setSearch(true)}
                  aria-label="Search workspace"
                >
                  <Icon name="Search" size={16} />
                  <span>Search anything</span>
                  <kbd>⌘ K</kbd>
                </button>
                <button
                  className="icon-btn notification-button"
                  aria-label="Notifications"
                  onClick={() => setNotifications(true)}
                >
                  <Icon name="Bell" />
                  {reviewCount > 0 && <i />}
                </button>
                <span className="topbar-divider" />
                <Link href="/creator" className="creator-switch">
                  <Icon name="UserRound" size={16} />
                  Creator view
                  <Icon name="ArrowUpRight" size={14} />
                </Link>
              </div>
            </header>
            <main className="main-content" key={tenant.id}>
              {activeMember.permissions.length === 0 && (
                <div className="readonly-banner">
                  <Icon name="Eye" size={15} />
                  You are viewing this workspace as {activeMember.name}. Changes
                  require an authorized team member.
                </div>
              )}
              {content}
            </main>
            <footer className="app-footer">
              <span>Thoughtfully connected. Powered by Forma.</span>
              <span>
                <span className="live-dot" />
                All changes saved in this browser
              </span>
            </footer>
          </div>
        </>
      )}
      {notice && (
        <div className="toast" role="status">
          <Icon name="CheckCircle2" size={18} />
          {notice}
        </div>
      )}
      {busy && (
        <div className="ai-working" role="status">
          <span className="ai-pulse">
            <Icon name="Sparkles" size={16} />
          </span>
          <span>
            Forma is connecting the dots<span className="dots">…</span>
            <small>Reviewing brand context and campaign signals</small>
          </span>
        </div>
      )}
      <Modal
        open={search}
        onClose={() => setSearch(false)}
        title="Find your next step"
      >
        <div className="search-box large">
          <Icon name="Search" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search campaigns, creators or pages…"
          />
        </div>
        <div className="search-results">
          {navigation
            .filter((n) => n.label.toLowerCase().includes(query.toLowerCase()))
            .map((n) => (
              <button key={n.path} onClick={() => navigate(n.path)}>
                <Icon name={n.icon} />
                <span>{n.label}</span>
                <Icon name="ArrowUpRight" size={15} />
              </button>
            ))}
          {campaigns
            .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
            .map((c) => (
              <button key={c.id} onClick={() => navigate("/campaigns/" + c.id)}>
                <Icon name="Megaphone" />
                <span>
                  {c.title}
                  <small>Campaign · {c.status}</small>
                </span>
                <Icon name="ArrowUpRight" size={15} />
              </button>
            ))}
          {query &&
            creators
              .filter((c) =>
                `${c.name} ${c.handle}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigate("/creators?profile=" + c.id)}
                >
                  <Avatar id={c.id} size={30} />
                  <span>
                    {c.name}
                    <small>@{c.handle}</small>
                  </span>
                  <Icon name="ArrowUpRight" size={15} />
                </button>
              ))}
        </div>
      </Modal>
      <Modal
        open={notifications}
        onClose={() => setNotifications(false)}
        title="You're in the loop"
        description="The next decisions that need a human touch."
      >
        <div className="search-results">
          {reviewCount === 0 ? (
            <p className="muted">
              All caught up. New activity will appear here.
            </p>
          ) : (
            campaigns.flatMap((c) =>
              c.participants
                .filter((p) => p.stage.endsWith("_review"))
                .map((p) => (
                  <button
                    key={c.id + p.creatorId}
                    onClick={() =>
                      navigate(
                        `/content?campaign=${c.id}&creator=${p.creatorId}`,
                      )
                    }
                  >
                    <Avatar id={p.creatorId} />
                    <span>
                      <strong>
                        {creators.find((cr) => cr.id === p.creatorId)?.name}{" "}
                        submitted{" "}
                        {p.stage === "script_review" ? "a script" : "content"}
                      </strong>
                      <small>{c.title}</small>
                    </span>
                    <Icon name="ChevronRight" size={16} />
                  </button>
                )),
            )
          )}
        </div>
      </Modal>
      <Modal
        open={guide}
        onClose={() => setGuide(false)}
        title="One idea. Every step connected."
        description="A presentation path through your Forma workspace."
        wide
      >
        <div className="guide-grid">
          {[
            {
              title: "Find the opportunity",
              text: "Analyze your products and turn a trend into a campaign.",
              path: "/intelligence",
              icon: "Sparkles",
            },
            {
              title: "Build the campaign",
              text: "Generate a brief, match creators and agree on a shortlist.",
              path: "/campaigns/new",
              icon: "Megaphone",
            },
            {
              title: "Start a conversation",
              text: "Personalize outreach and send a demo invitation.",
              path: "/inbox",
              icon: "MessageSquare",
            },
            {
              title: "Step into creator view",
              text: "Accept, sign, write a script and submit content.",
              path: "/creator",
              icon: "UserRound",
            },
            {
              title: "Make the call",
              text: "Review AI checks, ask for a revision or approve.",
              path: "/content",
              icon: "CheckCircle2",
            },
            {
              title: "Close the loop",
              text: "Track published work and approve creator payments.",
              path: "/payments",
              icon: "Wallet",
            },
          ].map((s, i) => (
            <button
              key={s.path}
              className="guide-step"
              onClick={() => navigate(s.path)}
            >
              <span className="step-number">0{i + 1}</span>
              <Icon name={s.icon} />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <Icon name="ArrowUpRight" size={16} />
            </button>
          ))}
        </div>
        <div className="demo-note">
          <Icon name="Info" size={17} />
          <p>
            All people, performance metrics and AI outputs are illustrative.
            Messages, signatures, subscriptions and payouts stay inside this
            demo. Use the workspace and team menus to preview tenant isolation
            and permissions.
          </p>
        </div>
        <div className="dialog-actions">
          <Button
            variant="secondary"
            icon="RotateCcw"
            onClick={() => setResetConfirm(true)}
          >
            Reset presentation data
          </Button>
          <Button onClick={() => setGuide(false)}>
            Let's explore
            <Icon name="ArrowRight" size={16} />
          </Button>
        </div>
      </Modal>
      <Modal
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        title="Start with a clean workspace?"
        description="This removes demo edits, new campaigns and workspaces in this browser. The original sample scenario will be restored."
      >
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setResetConfirm(false)}>
            Keep my changes
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              reset();
              setResetConfirm(false);
              setGuide(false);
              router.push("/");
            }}
          >
            Reset demo
          </Button>
        </div>
      </Modal>
    </div>
  );
}
