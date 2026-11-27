"use client";
import { Icon } from "./icon";
export function Metric({
  label,
  value,
  change,
  icon,
  sub,
}: {
  label: string;
  value: string;
  change?: string;
  icon?: string;
  sub?: string;
}) {
  return (
    <div className="metric">
      <div className="metric-label">
        {label}
        {icon && <Icon name={icon} size={16} />}
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-bottom">
        {change && (
          <span className="positive">
            <Icon name="TrendingUp" size={13} />
            {change}
          </span>
        )}
        <span>{sub || "vs. previous 30 days"}</span>
        <svg viewBox="0 0 90 26" className="sparkline" aria-hidden="true">
          <path d="M0 22L9 18L17 21L25 11L33 15L42 7L50 11L61 5L69 9L78 2L90 4" />
        </svg>
      </div>
    </div>
  );
}
