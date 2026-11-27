"use client";
import {
Badge,
Button,
Card,
Icon
} from "@/components/ui";
import {
planList
} from "@/features/settings/config";
import { useStore } from "@/lib/store";
import type { Dispatch,SetStateAction } from "react";
export function BillingSettings({yearly,setYearly,setPlan}: {yearly: boolean; setYearly: Dispatch<SetStateAction<boolean>>; setPlan: Dispatch<SetStateAction<string>>}) {
const {tenant,state,updateTenant,has,transact,log,toast,runAI,busy} = useStore();
return ((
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
                <div className="inline-group justify-between">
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
          <Card padding="default" className="usage-card">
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
          </Card>
          <div className="demo-note">
            <Icon name="Info" size={18} />
            <p>
              Plans and prices are illustrative. Changing plans updates this
              demo workspace and its credits. No payment information is
              collected and no subscription is charged.
            </p>
          </div>
        </>
      ));
}
