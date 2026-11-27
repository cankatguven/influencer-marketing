"use client";
import { type ReactNode } from "react";
import { Icon } from "./icon";
export function Empty({
  title,
  description,
  action,
  icon = "Search",
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: string;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={26} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
