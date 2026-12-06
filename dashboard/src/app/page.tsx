"use client";

import Link from "next/link";
import { ArrowRight, Database, Radar, ShieldAlert, Sparkles } from "lucide-react";

import { ScatterChart } from "@/components/charts/scatter-chart";
import { SignalRadar } from "@/components/signal-radar";
import { Callout, ChartFrame, EvidenceBadge, MetricCard, Section } from "@/components/ui";
import { overview, signals } from "@/lib/data";
import { CATEGORY_COLORS, SIGNAL_COLORS, formatNumber, formatRor } from "@/lib/utils";

export default function OverviewPage() {
  const summary = overview.summary;
  const top = overview.top_signals.slice(0, 8);
  const scatter = signals.rows.slice(0, 1200).map((row) => ({
    x: Math.log2(Math.max(row.ror, 1)),
    y: Math.log10(Math.max(row.a, 1)),
    a: Math.min(400, Math.max(12, Math.sqrt(Math.max(row.a, 1)) * 2)),
    drug: row.drug,
    event: row.event,
    tier: row.priority_signal ? "priority" : row.safety_signal ? "safety" : row.signal ? "statistical" : "indication",
  }));
  const colors = scatter.map((row) =>
    row.tier === "priority"
      ? SIGNAL_COLORS.priority
      : row.tier === "safety"
        ? SIGNAL_COLORS.safety
        : row.tier === "statistical"
          ? SIGNAL_COLORS.statistical
          : SIGNAL_COLORS.indication,
  );

  return (
    <div>
      <section className="dark-panel relative overflow-hidden rounded-2xl border border-white/10 p-5 sm:p-7 lg:p-9">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip border-rose-300/25 bg-rose-300/10 text-rose-200">SIGNATURE PROJECT 07</span>
              <span className="chip border-white/15 bg-white/5 text-white/65">PHARMACOVIGILANCE · DRUG SAFETY</span>
            </div>
            <h1 className="display mt-5 max-w-2xl text-[2.35rem] leading-[0.98] text-white sm:text-[3.35rem]">
              Every report is a hypothesis.
              <span className="block text-rose-300">None is a verdict.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
              1.47 million deduplicated FAERS cases, 170,742 drug–event pairs and an explicit indication-confounding
              flag. The maths is standard; the boundaries are the product.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/signals" className="btn btn-coral">
                <Radar className="h-3.5 w-3.5" /> Explore signals
              </Link>
              <Link href="/data" className="btn border-white/20 bg-white/5 text-white hover:bg-white/10">
                <Database className="h-3.5 w-3.5" /> See the data
              </Link>
              <Link href="/methods" className="btn border-white/15 bg-transparent text-white/65 hover:bg-white/5">
                <ShieldAlert className="h-3.5 w-3.5" /> Read the limits
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-white/40">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-teal-300" /> 4 quarterly extracts</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-rose-300" /> 40-drug panel</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> signal ≠ causation</span>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
            <SignalRadar compact />
            <div className="grid grid-cols-3 gap-2 px-2 pb-2">
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.15em] text-white/35">Cases</div>
                <div className="mono mt-1 text-sm text-white/85">{formatNumber(summary.total_cases, 0)}</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.15em] text-white/35">Serious</div>
                <div className="mono mt-1 text-sm text-rose-200">{formatNumber(Number(summary.serious_rate) * 100, 1)}%</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
                <div className="text-[8px] uppercase tracking-[0.15em] text-white/35">Priority</div>
                <div className="mono mt-1 text-sm text-amber-200">{formatNumber(summary.priority_signals, 0)}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {overview.kpis.map((kpi) => (
          <MetricCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.label.includes("AUROC") ? formatNumber(kpi.value, 3) : formatNumber(kpi.value, kpi.label.includes("Serious") ? 1 : 0)}
            unit={kpi.unit}
            note={kpi.note}
            tone={kpi.label.includes("Cases") ? "violet" : kpi.label.includes("Serious") ? "coral" : kpi.label.includes("Priority") ? "amber" : "teal"}
          />
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <ChartFrame
          title="The signal landscape"
          description="x: log₂(ROR); y: log₁₀(reports). The top-right quadrant combines large and disproportionate pairs. Red points are priority signals after indication filtering; slate points are indication-confounded."
          source="170,742 drug–event pairs · top 1,200 shown"
          footer={<span className="chip chip-coral">PRIORITY</span>}
        >
          <ScatterChart
            data={scatter}
            xKey="x"
            yKey="y"
            zKey="a"
            xLabel="log₂(ROR)"
            yLabel="log₁₀(reports)"
            height={320}
            colors={colors}
            xFormatter={(value) => value.toFixed(1)}
            yFormatter={(value) => value.toFixed(1)}
          />
          <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-muted">
            <span className="chip chip-coral">priority</span>
            <span className="chip chip-violet">safety signal</span>
            <span className="chip chip-amber">statistical</span>
            <span className="chip">indication-confounded</span>
          </div>
        </ChartFrame>

        <div className="card p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="eyebrow">Strongest priority signals</div>
              <h2 className="display mt-1 text-[1.45rem] text-ink">What rises after confounding is flagged.</h2>
            </div>
            <Sparkles className="h-4 w-4 text-coral" />
          </div>
          <div className="mt-4 space-y-2">
            {top.slice(0, 7).map((row, index) => (
              <div key={`${row.drug}-${row.event}`} className="rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="mono text-[9px] text-muted">{String(index + 1).padStart(2, "0")}</span>
                      <span className="truncate text-[11px] font-semibold text-ink">{row.event}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="chip chip-violet text-[9px]">{row.drug}</span>
                      <span className="chip text-[9px]" style={{ borderColor: `${CATEGORY_COLORS[row.category] ?? "#94a3b8"}44`, color: CATEGORY_COLORS[row.category] ?? "#64748b" }}>
                        {row.category}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="mono text-[13px] text-coral">{formatRor(row.ror)}</div>
                    <div className="text-[8px] uppercase tracking-[0.1em] text-muted">ROR</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Link href="/signals" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-violet hover:underline">
            Open the full explorer <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <Section title="What the data says before it says anything about causality" description="Three structural facts." className="mt-8">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-4">
            <div className="text-[10px] uppercase tracking-[0.14em] text-muted">Indication confounding</div>
            <div className="mono mt-2 text-2xl text-amber">{formatNumber(summary.indication_confounded, 0)}</div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              statistical signals where the event also appears as a reported indication for the same drug. Flagged, not
              deleted.
            </p>
          </div>
          <div className="card p-4">
            <div className="text-[10px] uppercase tracking-[0.14em] text-muted">Serious outcome</div>
            <div className="mono mt-2 text-2xl text-coral">{formatNumber(Number(summary.serious_rate) * 100, 1)}%</div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              of deduplicated cases carry at least one DE, LT, HO, DS, CA or RI outcome code. This is a report-level
              descriptor, not an incidence.
            </p>
          </div>
          <div className="card p-4">
            <div className="text-[10px] uppercase tracking-[0.14em] text-muted">Temporal movement</div>
            <div className="mono mt-2 text-2xl text-violet">{formatNumber(summary.emerging, 0)}</div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              pairs with higher H2 reporting odds and both-period support. Reporting changes are not risk changes.
            </p>
          </div>
        </div>
      </Section>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <Radar className="h-4 w-4 text-coral" />
          <h3 className="mt-3 text-sm font-semibold text-ink">Signal, not causality</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            ROR and PRR measure disproportionality in reports. They cannot tell you whether the drug caused the event.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <EvidenceBadge tier="DERIVED" label="ROR / PRR" />
            <span className="chip">spontaneous reporting</span>
          </div>
        </div>
        <div className="card p-5">
          <Database className="h-4 w-4 text-violet" />
          <h3 className="mt-3 text-sm font-semibold text-ink">Deduplicated by case</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            The latest case version across 2025 quarters replaces earlier follow-ups. The counts and the dedupe rule are
            exported.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <EvidenceBadge tier="REAL" label="FAERS 2025" />
            <span className="chip">1.47M cases</span>
          </div>
        </div>
        <div className="card p-5">
          <ShieldAlert className="h-4 w-4 text-amber" />
          <h3 className="mt-3 text-sm font-semibold text-ink">What is not claimed</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            No incidence, no causal effect, no regulatory action, no clinical recommendation. This is a research and
            teaching workspace.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="chip chip-amber">NO INCIDENCE</span>
            <span className="chip chip-amber">NO CAUSALITY</span>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <Callout tone="coral" title="The honest headline">
          The most frequent “signals” in FAERS are often the disease being treated or a medication-error term. The
          project surfaces those patterns instead of hiding them: indication flags, medication/product-use categories,
          period comparisons and a coded-term NLP caveat.
        </Callout>
      </div>
    </div>
  );
}
