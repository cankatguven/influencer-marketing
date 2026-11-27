"use client";
import {
Card,
Icon,
Toggle
} from "@/components/ui";
import { useStore } from "@/lib/store";
export function CampaignPreferences() {
const {tenant,state,updateTenant,has,transact,log,toast,runAI,busy} = useStore();
return ((
        <Card as="section" padding="default">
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
        </Card>
      ));
}
