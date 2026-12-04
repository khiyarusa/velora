import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="مسیر صفحه" className="flex flex-wrap items-center gap-1 text-xs text-muted">
      <Link href="/" className="hover:text-ink">خانه</Link>
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-1">
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          {item.href ? (
            <Link href={item.href} className="hover:text-ink">{item.label}</Link>
          ) : (
            <span className="text-ink-2">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function SectionHead({
  title,
  description,
  action,
  align = "start",
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "start" | "between";
  className?: string;
}) {
  return (
    <div className={cn("mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-12", className)}>
      <div className="max-w-2xl">
        <h2 className="text-balance">{title}</h2>
        {description ? <p className="mt-4 max-w-xl text-ink-2">{description}</p> : null}
      </div>
      {action ? <div className={cn("flex shrink-0 items-center gap-4", align === "between" && "ms-auto")}>{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-5 border border-dashed border-rule px-6 py-20 text-center", className)}>
      <span className="font-display text-4xl text-accent" aria-hidden>◇</span>
      <h3 className="text-2xl font-normal">{title}</h3>
      {description ? <p className="max-w-md text-sm text-ink-2">{description}</p> : null}
      {action}
    </div>
  );
}

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-rule bg-paper-2 text-ink-2",
    success: "border-success/30 bg-success/5 text-success",
    warning: "border-warning/30 bg-warning/5 text-ink-2",
    danger: "border-danger/30 bg-danger/5 text-danger",
  } as const;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("border px-4 py-3 text-sm", tones[tone], className)}>
      {title ? <p className="mb-1 font-medium">{title}</p> : null}
      {children}
    </div>
  );
}

export function FormStatus({ state }: { state?: { error?: string; success?: string } | null }) {
  if (!state?.error && !state?.success) return null;
  return <Alert tone={state.error ? "danger" : "success"}>{state.error ?? state.success}</Alert>;
}
