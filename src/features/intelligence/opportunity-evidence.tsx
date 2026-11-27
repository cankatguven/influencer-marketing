import { Badge,Icon } from "@/components/ui";
import type { Opportunity } from "@/lib/model";

export function OpportunityEvidence({
  opportunity,
  compact = false,
}: {
  opportunity: Opportunity;
  compact?: boolean;
}) {
  return (
    <details className="opportunity-evidence" open={compact ? undefined : true}>
      <summary>
        <span>
          <Icon name="BookOpen" size={17} />
          {compact
            ? "The opportunity behind this brief"
            : "What supports this direction"}
        </span>
        <Badge
          tone={opportunity.coverage === "Directional" ? "purple" : "amber"}
        >
          {opportunity.coverage}
        </Badge>
      </summary>
      <div className="opportunity-evidence-body pt-0 px-[16px] pb-[16px]">
        <p className="opportunity-meta text-[10px] text-muted leading-[1.7]">
          {opportunity.productName} · {opportunity.market} · Analyzed{" "}
          {new Date(opportunity.createdAt).toLocaleDateString("en-GB")} · Demo
          evidence
        </p>
        {opportunity.evidence.map((item) => (
          <div className="opportunity-evidence-row" key={item.label}>
            <h4>
              {item.label}
              <small>{item.source}</small>
            </h4>
            <p>{item.finding}</p>
          </div>
        ))}
        <p className="opportunity-limit">
          <Icon name="Info" size={15} />
          {opportunity.limitation}
        </p>
      </div>
    </details>
  );
}
