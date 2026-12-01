import { brandLogo } from "@/lib/avatars";
import { cn } from "@/lib/cn";

/** Workspace badge: the brand's logo when we have one, otherwise its initial. */
export function TenantLogo({
  tenant,
  className,
}: {
  tenant: { id: string; name: string; initials: string };
  className?: string;
}) {
  const logo = brandLogo(tenant.id);
  return (
    <span className={cn("workspace-icon", logo && "has-logo", className)}>
      {logo ? <img src={logo} alt={`${tenant.name} logo`} /> : tenant.initials}
    </span>
  );
}
