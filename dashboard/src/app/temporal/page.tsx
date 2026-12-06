"use client";

import { GitCompareArrows, TrendingDown, TrendingUp } from "lucide-react";

import { ScatterChart } from "@/components/charts/scatter-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, MetricCard, PageHeader, Section } from "@/components/ui";
import { temporal } from "@/lib/data";
import type { TemporalRow } from "@/lib/types";
import { CATEGORY_COLORS, formatNumber, formatRor } from "@/lib/utils";

function value(row: TemporalRow, key: string): number {
  const item = row[key];
  return typeof item === "number" ? item : 0;
}

function periodTable(rows: TemporalRow[], mode: "emerging" | "declining" | "new") {
  return (
    <div className="card overflow-hidden">
      <div className="max-h-[460px] overflow-auto scroll-thin">
        <table className="table">
          <thead className="sticky top-0 z-10 bg-white">
            <tr>
              <th>Drug</th>
              <th>Event</th>
              <th>Category</th>
              <th>H1 a</th>
              <th>H2 a</th>
              <th>H1 ROR</th>
              <th>H2 ROR</th>
              <th>{mode === "new" ? "H2 ROR025" : "Ratio"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 40).map((row, index) => (
              <tr key={`${row.drug}-${row.event}-${index}`}>
                <td className="mono text-[10px] font-medium text-violet">{String(row.drug)}</td>
                <td className="max-w-[240px] text-[10px] text-ink">{String(row.event)}</td>
                <td className="text-[9px] text-muted">{String(row.category ?? "Other")}</td>
                <td className="mono text-[10px]">{formatNumber(value(row, "cases_2025-H1"), 0)}</td>
                <td className="mono text-[10px]">{formatNumber(value(row, "cases_2025-H2"), 0)}</td>
                <td className="mono text-[10px] text-muted">{formatRor(value(row, "ror_2025-H1"))}</td>
                <td className="mono text-[10px] text-coral">{formatRor(value(row, "ror_2025-H2"))}</td>
                <td className="mono text-[10px] text-violet">
                  {mode === "new" ? formatNumber(value(row, "ror_low_2025-H2"), 2) : formatNumber(value(row, "ror_ratio"), 2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function TemporalPage() {
  const summary = temporal.summary;
  const scatter = temporal.scatter.map((row) => ({
    x: Math.log2(Math.max(value(row, "ror_2025-H1"), 1)),
    y: Math.log2(Math.max(value(row, "ror_2025-H2"), 1)),
    category: String(row.category ?? "Other"),
    event: String(row.event),
  }));
  const colors = scatter.map((row) => CATEGORY_COLORS[row.category] ?? "#94a3b8");

  return (
    <div>
      <PageHeader
        eyebrow="Temporal comparison"
        title="Reporting changes. Not risk changes."
        description="2025 H1 versus H2 on the same deduplicated case base. Emerging and declining rows require support in both periods and exclude indication-confounded pairs; they remain reporting patterns, not incidence trends."
        badges={
          <>
            <EvidenceBadge tier="DERIVED" label="H1 vs H2" />
            <span className="chip chip-coral">{formatNumber(summary.emerging)} emerging</span>
            <span className="chip chip-violet">{formatNumber(summary.new_in_h2)} new / increased</span>
            <span className="chip chip-amber">{formatNumber(summary.declining)} declining</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <GitCompareArrows className="h-3.5 w-3.5 text-violet" /> descriptive comparison
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="H1 cases" value={formatNumber(summary.h1_cases)} note="FDA receipt January–June 2025" tone="violet" />
        <MetricCard label="H2 cases" value={formatNumber(summary.h2_cases)} note="FDA receipt July–December 2025" tone="coral" />
        <MetricCard label="Emerging pairs" value={formatNumber(summary.emerging)} note="both periods ≥ 5, H2 ROR025 > 1, ratio ≥ 1.5" tone="amber" />
        <MetricCard label="Declining pairs" value={formatNumber(summary.declining)} note="both periods ≥ 5, H1 ROR025 > 1, ratio ≤ 0.67" tone="teal" />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_1fr]">
        <ChartFrame
          title="H1 vs H2 reporting odds"
          description="Points above the diagonal have higher H2 disproportionality. Both axes are log₂(ROR)."
          source="Top 600 temporal pairs · indication-confounded rows excluded from the flags, not from the scatter"
        >
          <ScatterChart
            data={scatter}
            xKey="x"
            yKey="y"
            xLabel="log₂(ROR) 2025-H1"
            yLabel="log₂(ROR) 2025-H2"
            height={330}
            colors={colors}
            diagonal
            xFormatter={(value) => value.toFixed(1)}
            yFormatter={(value) => value.toFixed(1)}
          />
        </ChartFrame>
        <div className="space-y-4">
          <Callout tone="coral" title="The denominator changed too">
            H2 has more cases than H1 ({formatNumber(summary.h2_cases)} vs {formatNumber(summary.h1_cases)}). ROR is
            within-period and is less sensitive to that shift than a raw count, but reporting composition can still
            change.
          </Callout>
          <Callout tone="amber" title="Three reasons a ratio moves">
            A genuine change in reporting, a change in the reporting population, or a change in the event/drug coding.
            The dashboard cannot distinguish them.
          </Callout>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-coral" />
              <h3 className="text-sm font-semibold text-ink">What “emerging” means here</h3>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              H1 ≥ 5 reports, H2 ≥ 5 reports, H2 ROR025 &gt; 1 and H2/H1 ROR ratio ≥ 1.5, with no indication flag. It is a
              descriptive reporting-change flag, not a safety alert.
            </p>
          </div>
        </div>
      </div>

      <Section title="Emerging reporting patterns" description="Ranked by the H2/H1 ROR ratio. Use this to prioritise a review, not to conclude causation." className="mt-8">
        {periodTable(temporal.emerging, "emerging")}
      </Section>

      <div className="grid gap-4 xl:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-coral" />
            <h2 className="display text-[1.25rem] text-ink">New or increased in H2</h2>
          </div>
          {periodTable(temporal.new_in_h2, "new")}
        </div>
        <div>
          <div className="mb-3 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-teal" />
            <h2 className="display text-[1.25rem] text-ink">Declining patterns</h2>
          </div>
          {periodTable(temporal.declining, "declining")}
        </div>
      </div>

      <div className="mt-6">
        <MethodNote title="Why both-period support matters">
          A pair that appears once in H1 and 1,000 times in H2 can produce an enormous ratio without a stable baseline.
          Requiring at least five reports in each period reduces that artefact, but it does not eliminate small-number
          instability. The counts are shown next to every ratio.
        </MethodNote>
      </div>
    </div>
  );
}
