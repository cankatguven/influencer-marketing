"use client";
import {
Button,
Card,
Icon
} from "@/components/ui";
import { fonts } from "@/design-system/typography";
import {
themes
} from "@/features/settings/config";
import { useStore } from "@/lib/store";
export function AppearanceSettings() {
const {tenant,state,updateTenant,has,transact,log,toast,runAI,busy} = useStore();
return ((
        <Card as="section" padding="default">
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
            {fonts.map((f) => (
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
        </Card>
      ));
}
