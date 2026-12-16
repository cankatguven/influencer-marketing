"use client";
import { Checkbox,Input } from "@/components/ui";

import { AvatarStack,Button,Field,Icon } from "@/components/ui";
import { Select } from "@/components/ui/select";
import { agents,permissions,uid,type Tenant,type Theme } from "@/lib/model";
import type { CampaignType } from "@/domain/types";
import { campaignFormats } from "@/features/campaigns/campaign-formats";
import { useStore } from "@/lib/store";
import { BrandMark } from "@/components/brand/brand-mark";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useFlowNavigation } from "@/hooks/use-flow-navigation";
import { useSessionState } from "@/hooks/use-session-state";
import { updateQuery } from "@/hooks/use-navigation-state";

import { recommendedTheme } from "@/design-system/themes";
import { planList,themes } from "@/features/settings/config";
export function Onboarding() {
  const { transact, toast } = useStore();
  const flow = useFlowNavigation("onboarding", ["brand", "workspace", "plan"]);
  const { key: draftKey, setStep } = flow;
  const [name, setName] = useSessionState(`${draftKey}:name`, "");
  const [email, setEmail] = useSessionState(`${draftKey}:email`, "");
  const [person, setPerson] = useSessionState(`${draftKey}:person`, "");
  const [industry, setIndustry] = useSessionState(`${draftKey}:industry`, "Beauty & wellness");
  const [pickedTheme, setTheme] = useSessionState<Theme | null>(`${draftKey}:pickedTheme`, null);
  const theme = pickedTheme ?? recommendedTheme(industry);
  const [plan, setPlan] = useSessionState(`${draftKey}:plan`, "Growth");
  const [types, setTypes] = useSessionState<CampaignType[]>(`${draftKey}:types`, ["Fixed"]);
  const [agreed, setAgreed] = useSessionState(`${draftKey}:agreed`, false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const validBrand = Boolean(name.trim() && person.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  const step = validBrand ? flow.step : 0;
  useEffect(() => {
    if (!validBrand && flow.step > 0) updateQuery({ step: "brand" }, "replace");
  }, [validBrand, flow.step]);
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
    if (!validBrand || !agreed || done || flow.completed) return;
    const id = uid();
    const p = planList.find((p) => p.name === plan)!;
    const tenant: Tenant = {
      id,
      name: name.trim(),
      initials: name.trim().slice(0, 1),
      industry,
      theme,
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
    flow.finish("/products");
  }
  if (flow.completed) return null;
  return (
    <div className={`onboarding theme-${theme}`}>
      <aside className="onboarding-story">
        <BrandMark size="lg" />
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
              <Input
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                placeholder="Alex Morgan"
              />
            </Field>
            <Field label="Work email">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@yourbrand.com"
              />
            </Field>
            <Field label="Brand name">
              <Input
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
                <option>Sports & fitness</option>
                <option>Technology & electronics</option>
                <option>Travel & hospitality</option>
                <option>Something else</option>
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
                    <small>{t.sector}</small>
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Your campaign formats">
              <div className="permissions-list flex flex-col gap-[15px] bg-surface-soft border border-solid border-line rounded-sm p-[20px]">
                {campaignFormats.map(({ type: t, title }) => (
                  <label key={t} className="checkbox-label">
                    <Checkbox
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
                    {title}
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
              <Checkbox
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
