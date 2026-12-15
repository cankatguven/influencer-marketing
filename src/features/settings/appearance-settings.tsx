"use client";
import { featureFlags } from "@/config/feature-flags";
import { Badge, Button, Card, Icon } from "@/components/ui";
import { recommendedTheme, type ColorScheme } from "@/design-system/themes";
import { themes } from "@/features/settings/config";
import { useStore } from "@/lib/store";

const schemes: { id: ColorScheme; name: string; note: string; icon: string }[] = [
  { id: "light", name: "Light", note: "Bright and open", icon: "Sun" },
  { id: "dark", name: "Dark", note: "Easy on the eyes", icon: "Moon" },
  { id: "system", name: "System", note: "Follows your device", icon: "Monitor" },
];

function SchemePreview({ theme, scheme }: { theme: string; scheme: "light" | "dark" }) {
  return (
    <span className={`scheme-preview theme-${theme} scheme-${scheme}`}>
      <span className="scheme-preview-sidebar">
        <b />
        <i />
        <i />
        <i />
      </span>
      <span className="scheme-preview-content">
        <i />
        <span />
        <span />
      </span>
    </span>
  );
}

export function AppearanceSettings() {
  const { tenant, state, updateTenant, transact, has, toast } = useStore();
  const suggested = recommendedTheme(tenant.industry);
  const scheme = state.scheme ?? "light";
  return (
    <Card as="section" padding="default">
      <div className="settings-section-title">
        <span className="small-icon lavender">
          <Icon name="Palette" size={20} />
        </span>
        <div>
          <h3>A personality that feels like you.</h3>
          <p>
            Typography, shape, colour and rhythm change together across every
            page, chart and creator touchpoint. Your workflows stay exactly
            where they are.
          </p>
        </div>
      </div>
      <div className="persona-grid">
        {themes.map((t) => {
          const selected = tenant.theme === t.id;
          return (
            <button
              key={t.id}
              className={`persona-card theme-${t.id} ${selected ? "selected" : ""}`}
              aria-pressed={selected}
              aria-label={`${t.name} — ${t.sector}. ${t.description}`}
              disabled={!has("settings")}
              onClick={() => {
                if (featureFlags.cosnovaPresentation) {
                  // Cosnova brands share one theme, so switching brands never changes it.
                  transact((s) => {
                    for (const brand of s.tenants) brand.theme = t.id;
                  }, "settings");
                  toast(`${t.name} is now the shared personality of every brand.`);
                  return;
                }
                updateTenant({ theme: t.id });
                toast(`${t.name} is now ${tenant.name}’s personality.`);
              }}
            >
              <span className="persona-preview">
                <span className="persona-sector">{t.sector}</span>
                <span className="persona-title">
                  Good things,
                  <br />
                  <em>made together.</em>
                </span>
                <span className="persona-ui">
                  <span className="persona-btn">Create</span>
                  <span className="persona-ghost">Explore</span>
                  <span className="persona-swatches" aria-hidden>
                    <i className="bg-accent" />
                    <i className="bg-ai" />
                    <i className="bg-ink" />
                  </span>
                </span>
              </span>
              <span className="persona-meta">
                <span className="persona-name">
                  <strong>{t.name}</strong>
                  {t.id === suggested && !selected && (
                    <Badge tone="purple">Suggested</Badge>
                  )}
                  {selected && (
                    <span className="persona-check">
                      <Icon name="Check" size={13} />
                    </span>
                  )}
                </span>
                <small>{t.description}</small>
                <small className="persona-fonts">{t.fonts}</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="section-divider" />
      <h3>Light or dark.</h3>
      <p className="muted">
        A personal preference. It follows you across every workspace in this
        browser.
      </p>
      <div className="scheme-options" role="radiogroup" aria-label="Color scheme">
        {schemes.map((s) => (
          <button
            key={s.id}
            role="radio"
            aria-checked={scheme === s.id}
            className={scheme === s.id ? "selected" : ""}
            onClick={() =>
              transact((next) => {
                next.scheme = s.id;
              })
            }
          >
            {s.id === "system" ? (
              <span className="scheme-split">
                <SchemePreview theme={tenant.theme} scheme="light" />
                <SchemePreview theme={tenant.theme} scheme="dark" />
              </span>
            ) : (
              <SchemePreview theme={tenant.theme} scheme={s.id} />
            )}
            <span className="scheme-label">
              <Icon name={s.icon} size={15} />
              <strong>{s.name}</strong>
              <small>{s.note}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="appearance-live-preview">
        <span className="eyebrow">YOUR BRAND, IN CONTEXT</span>
        <h2>
          Good things happen
          <br />
          when the <em>right people</em> meet.
        </h2>
        <p>{tenant.name} · Thoughtfully connected.</p>
        <div className="inline-group">
          <Button disabled>
            Let’s make it happen
            <Icon name="ArrowUpRight" size={16} />
          </Button>
          <Button variant="secondary" disabled>
            Browse creators
          </Button>
        </div>
      </div>
    </Card>
  );
}
