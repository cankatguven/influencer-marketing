"use client";
import { Select } from "./select";
import {
  useEffect,
  useRef,
  useId,
  isValidElement,
  cloneElement,
  type ReactNode,
  type ButtonHTMLAttributes,
} from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Check,
  CheckCheck,
  CheckCircle2,
  Plus,
  X,
  Search,
  LayoutDashboard,
  UsersRound,
  Megaphone,
  Sparkles,
  ChartNoAxesCombined,
  MessageSquare,
  Clapperboard,
  Wallet,
  Settings,
  HelpCircle,
  Bell,
  Sun,
  Menu,
  MoreHorizontal,
  Filter,
  SlidersHorizontal,
  Instagram,
  Youtube,
  Heart,
  Bookmark,
  Globe,
  MapPin,
  Star,
  Clock,
  CalendarDays,
  FileText,
  FileCheck2,
  Send,
  Download,
  Upload,
  ShieldCheck,
  ScanText,
  TrendingUp,
  ChartColumn,
  Play,
  Pause,
  RotateCcw,
  ExternalLink,
  Mail,
  Copy,
  Trash2,
  Eye,
  Lock,
  CheckSquare,
  Briefcase,
  Package,
  Palette,
  Type,
  Building2,
  CreditCard,
  LogOut,
  Link2,
  Image as ImageIcon,
  LoaderCircle,
  AlertCircle,
  ArrowUp,
  Circle,
  BookOpen,
  Target,
  Info,
  ChevronsUpDown,
  Music2,
  Ellipsis,
  Lightbulb,
  Flag,
  UserRound,
  MoveUpRight,
} from "lucide-react";
const icons = {
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Check,
  CheckCheck,
  CheckCircle2,
  Plus,
  X,
  Search,
  LayoutDashboard,
  UsersRound,
  Megaphone,
  Sparkles,
  ChartNoAxesCombined,
  MessageSquare,
  Clapperboard,
  Wallet,
  Settings,
  HelpCircle,
  Bell,
  Sun,
  Menu,
  MoreHorizontal,
  Filter,
  SlidersHorizontal,
  Instagram,
  Youtube,
  Heart,
  Bookmark,
  Globe,
  MapPin,
  Star,
  Clock,
  CalendarDays,
  FileText,
  FileCheck2,
  Send,
  Download,
  Upload,
  ShieldCheck,
  ScanText,
  TrendingUp,
  ChartColumn,
  Play,
  Pause,
  RotateCcw,
  ExternalLink,
  Mail,
  Copy,
  Trash2,
  Eye,
  Lock,
  CheckSquare,
  Briefcase,
  Package,
  Palette,
  Type,
  Building2,
  CreditCard,
  LogOut,
  Link2,
  ImageIcon,
  LoaderCircle,
  AlertCircle,
  ArrowUp,
  Circle,
  BookOpen,
  Target,
  Info,
  ChevronsUpDown,
  Music2,
  Ellipsis,
  Lightbulb,
  Flag,
  UserRound,
  MoveUpRight,
};
export function Icon({
  name,
  size = 18,
  className = "",
  ...props
}: {
  name: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  const Component = icons[name as keyof typeof icons] || Circle;
  return (
    <Component
      size={size}
      strokeWidth={1.7}
      className={className}
      aria-hidden="true"
      {...props}
    />
  );
}
export function Button({
  children,
  variant = "primary",
  icon,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "ai" | "danger";
  icon?: string;
}) {
  return (
    <button className={`btn btn-${variant} ${className}`} {...props}>
      {icon && <Icon name={icon} size={16} />} {children}
    </button>
  );
}
export function Badge({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: ReactNode;
  tone?: string;
  dot?: boolean;
}) {
  return (
    <span className={`badge badge-${tone}`}>
      {dot && <span className="status-dot" />}
      {children}
    </span>
  );
}
export function Avatar({
  id,
  name,
  size = 36,
}: {
  id?: string;
  name?: string;
  size?: number;
}) {
  return id ? (
    <img
      className="avatar"
      src={`/images/creator-${id}.jpg`}
      alt={name || ""}
      width={size}
      height={size}
    />
  ) : (
    <span
      className="avatar avatar-initial"
      style={{ width: size, height: size }}
    >
      {name
        ?.split(" ")
        .map((s) => s[0])
        .slice(0, 2)
        .join("") || "AM"}
    </span>
  );
}
export function AvatarStack({ ids }: { ids: string[] }) {
  return (
    <div className="avatar-stack">
      {ids.slice(0, 4).map((id) => (
        <Avatar key={id} id={id} size={26} />
      ))}
      {ids.length > 4 && <span className="avatar more">+{ids.length - 4}</span>}
    </div>
  );
}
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
export function PageHead({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="head-actions">{actions}</div>}
    </div>
  );
}
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
  drawer = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
    return () => {
      if (d?.open) d.close();
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? "dialog-wide" : ""} ${drawer ? "dialog-drawer" : ""}`}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby={titleId}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <Icon name="X" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  const fieldId = useId();
  if (isValidElement(children) && children.type === Select) {
    return (
      <div className="field">
        <label id={`${fieldId}-label`} htmlFor={fieldId}>
          {label}
        </label>
        {cloneElement(
          children as React.ReactElement<React.ComponentProps<typeof Select>>,
          {
            id: fieldId,
            "aria-labelledby": `${fieldId}-label`,
            "aria-describedby": hint ? `${fieldId}-hint` : undefined,
          },
        )}
        {hint && <small id={`${fieldId}-hint`}>{hint}</small>}
      </div>
    );
  }
  const control =
    isValidElement(children) &&
    typeof children.type === "string" &&
    ["input", "textarea", "select"].includes(children.type);
  if (!control)
    return (
      <div className="field" role="group" aria-label={label}>
        <span>{label}</span>
        {children}
        {hint && <small>{hint}</small>}
      </div>
    );
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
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
export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? "on" : ""}`}
      disabled={disabled}
      onClick={onChange}
    >
      <span />
    </button>
  );
}
export function DownloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][],
) {
  const text = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => {
          let s = String(value);
          if (/^[=+@-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\n");
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/csv;charset=utf-8;" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
