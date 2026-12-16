"use client";
import {
Card,
Icon,
Toggle
} from "@/components/ui";
import { campaignFormats } from "@/features/campaigns/campaign-formats";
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
          {campaignFormats.map(({ type: t, icon, setting }) => (
            <div className="preference-row" key={t}>
              <span className="small-icon mint">
                <Icon
                  name={icon}
                  size={21}
                />
              </span>
              <div>
                <strong>
                  {setting.title}
                </strong>
                <p>
                  {setting.text}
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
              At least one campaign format stays enabled. Sales and commission
              payouts are not tracked in this demo.
            </p>
          </div>
        </Card>
      ));
}
