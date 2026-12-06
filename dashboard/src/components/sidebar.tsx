"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Brain,
  Database,
  GitCompareArrows,
  LayoutDashboard,
  Pill,
  Radar,
  Tags,
} from "lucide-react";

import { cn } from "@/lib/utils";

const groups = [
  {
    label: "Surveillance",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/data", label: "Data & provenance", icon: Database },
    ],
  },
  {
    label: "Signals",
    items: [
      { href: "/signals", label: "Signal explorer", icon: Radar },
      { href: "/drugs", label: "Drug profiles", icon: Pill },
      { href: "/events", label: "Event taxonomy", icon: Tags },
      { href: "/temporal", label: "Temporal comparison", icon: GitCompareArrows },
    ],
  },
  {
    label: "Intelligence",
    items: [{ href: "/nlp", label: "NLP triage", icon: Brain }],
  },
  {
    label: "Evidence",
    items: [{ href: "/methods", label: "Methods & limits", icon: BookOpen }],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="dark-panel sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col border-r border-white/10 lg:flex">
      <div className="px-5 pb-5 pt-6">
        <Link href="/" className="group block">
          <div className="flex items-center gap-2.5">
            <span className="relative grid h-9 w-9 place-items-center rounded-lg border border-rose-300/25 bg-rose-300/10">
              <Radar className="h-5 w-5 text-rose-300" strokeWidth={1.8} />
              <span className="signal-ring absolute inset-0 rounded-lg border border-rose-300/25" />
            </span>
            <div>
              <div className="text-[14px] font-semibold leading-tight tracking-tight text-white">
                Signal Desk
                <span className="block text-[10px] font-normal uppercase tracking-[0.2em] text-rose-300/60">
                  pharmacovigilance · 07
                </span>
              </div>
            </div>
          </div>
        </Link>
        <p className="mt-4 text-[11px] leading-relaxed text-white/50">
          FAERS disproportionality with indication confounding, reporting bias and causality made explicit.
        </p>
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] px-3 py-2">
          <span className="signal-ring h-1.5 w-1.5 rounded-full bg-rose-300" />
          <span className="mono text-[9px] uppercase tracking-[0.16em] text-rose-200/80">2025 Q1–Q4 · deduplicated</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-6 scroll-thin" aria-label="Primary">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            <div className="px-2 pb-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/30">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn("nav-link")}
                    data-active={active}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg border border-white/10 bg-white/[0.035] p-3">
          <div className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">Snapshot</div>
          <div className="mono mt-1 text-xs text-white/80">2026-12-06</div>
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="chip border-teal-300/25 bg-teal-300/10 text-teal-200">REAL</span>
            <span className="chip border-rose-300/25 bg-rose-300/10 text-rose-200">DERIVED</span>
            <span className="chip border-amber-300/25 bg-amber-300/10 text-amber-200">ILLUSTRATIVE</span>
          </div>
          <div className="mono mt-2 text-[9px] text-white/35">no causality · no incidence</div>
        </div>
      </div>
    </aside>
  );
}
