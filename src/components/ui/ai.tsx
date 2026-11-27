"use client";
import { type ReactNode } from "react";
import { Badge } from "./badge";
import { Button } from "./button";
import { Icon } from "./icon";
export function AIResult({
  title,
  children,
  footnote,
}: {
  title: string;
  children: ReactNode;
  footnote?: string;
}) {
  return (
    <div className="ai-result">
      <div className="ai-result-title">
        <Icon name="Sparkles" size={17} />
        <strong>{title}</strong>
        <Badge tone="purple">AI insight</Badge>
      </div>
      {children}
      {footnote && (
        <div className="ai-footnote">
          <Icon name="Info" size={13} />
          {footnote}
        </div>
      )}
    </div>
  );
}
export function AIButton({
  onClick,
  busy,
  children,
  disabled = false,
}: {
  onClick: () => void;
  busy: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="ai"
      icon={busy ? "LoaderCircle" : "Sparkles"}
      className={busy ? "loading" : ""}
      onClick={onClick}
      disabled={busy || disabled}
    >
      {busy ? "Connecting the dots…" : children}
    </Button>
  );
}
