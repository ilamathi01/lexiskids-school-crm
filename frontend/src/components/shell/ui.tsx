import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { initials } from "@/data/students";

export function PageHeader({
  title,
  onBack,
  action,
}: {
  title: string;
  onBack?: () => void;
  action?: ReactNode;
}) {
  return (
    <header className="page-header sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-card py-3">
      <div className="flex min-w-0 items-center gap-1">
        {onBack && (
          <button
            onClick={onBack}
            aria-label="Back"
            className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <h1 className="truncate text-xl font-bold text-ink">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`h-9 shrink-0 rounded-full px-3.5 text-[11.5px] font-semibold ${active ? "bg-primary text-primary-foreground" : "border border-border bg-card text-ink"}`}
    >
      {children}
    </button>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary"
    >
      {initials(name)}
    </span>
  );
}

export function StatusPill({ status }: { status: "Active" | "Left" }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${status === "Active" ? "bg-income-soft text-income" : "bg-muted text-muted-foreground"}`}
    >
      {status}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[14px] border border-border bg-card shadow-card ${className}`}>
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  className = "",
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" }) {
  return (
    <button
      {...props}
      className={`h-11 shrink-0 rounded-[12px] px-4 text-[13px] ${variant === "primary" ? "bg-primary font-bold text-primary-foreground" : "text-muted-foreground"} ${className}`}
    >
      {children}
    </button>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:items-center"
      role="dialog"
      aria-label={title}
    >
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/40" />
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[20px] bg-card p-4 pb-6 md:rounded-[20px]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-ink">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center text-ink"
          >
            ✕
          </button>
        </div>
        <div className="space-y-3">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  t,
  children,
  error,
  errorId,
}: {
  t: string;
  children: ReactNode;
  error?: string;
  errorId?: string;
}) {
  return (
    <div className="block min-w-0">
      <label className="block min-w-0">
        <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">{t}</span>
        {children}
      </label>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-[11px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputCls =
  "h-11 min-w-0 max-w-full w-full rounded-[12px] border border-border bg-card px-3 text-[13px] outline-none focus:border-primary";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex min-h-28 items-center justify-center rounded-[14px] border border-border bg-card text-[13px] text-muted-foreground"
    >
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-[14px] border border-dashed border-border bg-card px-4 py-8 text-center">
      <p className="text-[13px] font-bold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-[12px] leading-5 text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button type="button" aria-label="Cancel" className="absolute inset-0" onClick={onCancel} />
      <div className="relative w-full max-w-sm rounded-t-[20px] bg-card p-5 pb-6 shadow-card md:rounded-[20px]">
        <h2 className="text-[16px] font-bold text-ink">{title}</h2>
        <p className="mt-2 text-[13px] leading-5 text-muted-foreground">{description}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <PrimaryButton variant="ghost" className="border border-border" onClick={onCancel}>
            Cancel
          </PrimaryButton>
          <PrimaryButton
            disabled={busy}
            className={destructive ? "!bg-pending" : ""}
            onClick={onConfirm}
          >
            {busy ? "Please wait…" : confirmLabel}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
