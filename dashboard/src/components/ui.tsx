import type { ReactNode } from "react";
import { Info, TrendingDown, TrendingUp } from "lucide-react";

import { cn, TIER_STYLES } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  badges,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  badges?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-5 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <div className="eyebrow mb-2 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-coral" />
          {eyebrow}
        </div>
        <h1 className="display text-[2.1rem] leading-[1.02] text-ink sm:text-[2.75rem]">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
        {badges ? <div className="mt-4 flex flex-wrap items-center gap-2">{badges}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function EvidenceBadge({ tier, label }: { tier: string; label?: string }) {
  return (
    <span className={cn(TIER_STYLES[tier] ?? "chip")}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label ?? tier}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  unit,
  note,
  trend,
  tone = "violet",
}: {
  label: string;
  value: string;
  unit?: string;
  note?: string;
  trend?: { value: string; direction: "up" | "down" | "flat" };
  tone?: "violet" | "coral" | "amber" | "teal" | "ink";
}) {
  const tones: Record<string, string> = {
    violet: "text-violet",
    coral: "text-coral",
    amber: "text-amber",
    teal: "text-teal",
    ink: "text-ink",
  };
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">{label}</div>
        {trend ? (
          <span className="flex items-center gap-1 text-[10px] text-muted">
            {trend.direction === "up" ? (
              <TrendingUp className="h-3 w-3 text-success" />
            ) : trend.direction === "down" ? (
              <TrendingDown className="h-3 w-3 text-danger" />
            ) : null}
            {trend.value}
          </span>
        ) : null}
      </div>
      <div className={cn("mono mt-3 flex items-baseline gap-1 text-[1.7rem] font-medium leading-none", tones[tone])}>
        {value}
        {unit ? <span className="text-xs font-normal text-muted">{unit}</span> : null}
      </div>
      {note ? <p className="mt-2 text-[11px] leading-relaxed text-muted">{note}</p> : null}
    </div>
  );
}

export function ChartFrame({
  title,
  description,
  source,
  actions,
  children,
  className,
  footer,
}: {
  title: string;
  description?: string;
  source?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  footer?: ReactNode;
}) {
  return (
    <section className={cn("card overflow-hidden", className)}>
      <div className="flex flex-col gap-2 border-b border-line px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div>
          <h2 className="text-[13px] font-semibold tracking-tight text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <div className="p-3 sm:p-4">{children}</div>
      {source || footer ? (
        <div className="flex flex-col gap-1 border-t border-line px-4 py-2.5 text-[10px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span>{source}</span>
          {footer}
        </div>
      ) : null}
    </section>
  );
}

export function Section({
  title,
  description,
  actions,
  children,
  id,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section id={id} className={cn("mb-8 scroll-mt-20", className)}>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="display text-[1.35rem] leading-tight text-ink">{title}</h2>
          {description ? <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function MethodNote({ title = "Method note", children }: { title?: string; children: ReactNode }) {
  return (
    <details className="group rounded-lg border border-line bg-white/60 px-4 py-3 text-xs text-muted">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-ink">
        <Info className="h-3.5 w-3.5 text-violet" />
        {title}
        <span className="ml-auto text-[10px] text-muted group-open:hidden">Open</span>
        <span className="ml-auto hidden text-[10px] text-muted group-open:inline">Close</span>
      </summary>
      <div className="mt-2 leading-relaxed">{children}</div>
    </details>
  );
}

export function Callout({
  tone = "violet",
  title,
  children,
  className,
}: {
  tone?: "violet" | "coral" | "amber" | "teal" | "danger";
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const tones: Record<string, string> = {
    violet: "border-violet/25 bg-violetsoft/60 text-violet",
    coral: "border-coral/25 bg-coralsoft/60 text-coral",
    amber: "border-amber/25 bg-ambersoft/60 text-amber",
    teal: "border-teal/25 bg-tealsoft/60 text-teal",
    danger: "border-danger/25 bg-dangersoft/60 text-danger",
  };
  return (
    <div className={cn("rounded-lg border px-4 py-3.5", tones[tone], className)}>
      <div className="text-[11px] font-semibold uppercase tracking-[0.12em]">{title}</div>
      <div className="mt-1 text-xs leading-relaxed text-ink/80">{children}</div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line bg-white/40 px-6 py-12 text-center">
      <div>
        <div className="text-sm font-medium text-ink">{title}</div>
        <div className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">{children}</div>
      </div>
    </div>
  );
}

export function MiniStat({ label, value, tone = "ink" }: { label: string; value: string; tone?: "ink" | "violet" | "coral" | "amber" | "danger" | "teal" }) {
  const tones: Record<string, string> = {
    ink: "text-ink",
    violet: "text-violet",
    coral: "text-coral",
    amber: "text-amber",
    danger: "text-danger",
    teal: "text-teal",
  };
  return (
    <div className="rounded-lg border border-line bg-white/60 px-3 py-2.5">
      <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</div>
      <div className={cn("mono mt-1 text-sm", tones[tone])}>{value}</div>
    </div>
  );
}
