"use client";

import { Tags } from "lucide-react";

import { BarChart } from "@/components/charts/bar-chart";
import { ScatterChart } from "@/components/charts/scatter-chart";
import { Callout, ChartFrame, EvidenceBadge, MethodNote, PageHeader, Section } from "@/components/ui";
import { events } from "@/lib/data";
import { CATEGORY_COLORS, formatNumber, formatPercent } from "@/lib/utils";

export default function EventsPage() {
  const categories = events.categories.slice(0, 16).map((row) => ({
    category: row.category,
    cases: row.cases,
    serious: Math.round(row.serious_rate * 100),
  }));
  const scatter = events.top.slice(0, 200).map((row) => ({
    x: Math.log10(Math.max(row.cases, 1)),
    y: row.serious_rate * 100,
    event: row.event,
    category: row.category,
  }));
  const colors = scatter.map((row) => CATEGORY_COLORS[row.category] ?? "#94a3b8");

  return (
    <div>
      <PageHeader
        eyebrow="Event taxonomy"
        title="The vocabulary of harm is not neutral."
        description="MedDRA preferred terms are used as distributed in FAERS. A transparent 16-category keyword crosswalk groups them for communication; it is not the MedDRA System Organ Class hierarchy."
        badges={
          <>
            <EvidenceBadge tier="REAL" label="MedDRA PT strings" />
            <EvidenceBadge tier="ILLUSTRATIVE" label="keyword crosswalk" />
            <span className="chip chip-cyan">{formatNumber(events.total_events)} unique terms</span>
          </>
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted">
            <Tags className="h-3.5 w-3.5 text-violet" /> top 300 terms
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <ChartFrame title="Event mentions by communication category" description="A case can mention several events, so category ‘cases’ are event mentions, not unique patients." source="Top 300 events · 16-category crosswalk">
          <BarChart
            data={categories}
            xKey="category"
            layout="vertical"
            height={360}
            series={[{ key: "cases", label: "event mentions", color: "#5b21b6" }]}
            yFormatter={(value) => formatNumber(value, 0)}
          />
        </ChartFrame>
        <ChartFrame title="Frequency vs serious-outcome share" description="Each point is a top-200 event. High-frequency, high-serious events deserve review; rarity is not causality." source="Report-level serious outcome flag">
          <ScatterChart
            data={scatter}
            xKey="x"
            yKey="y"
            xLabel="log₁₀(event cases)"
            yLabel="serious outcome (%)"
            height={330}
            colors={colors}
            xFormatter={(value) => value.toFixed(1)}
            yFormatter={(value) => `${value.toFixed(0)}%`}
          />
          <div className="mt-2 flex flex-wrap gap-1 text-[9px] text-muted">
            {Object.entries(CATEGORY_COLORS).slice(0, 8).map(([name, color]) => (
              <span key={name} className="chip" style={{ borderColor: `${color}55`, color }}>{name}</span>
            ))}
          </div>
        </ChartFrame>
      </div>

      <Section title="Category ledger" description="The crosswalk is visible, editable and deliberately modest." className="mt-8">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {events.categories.slice(0, 16).map((row) => (
            <div key={row.category} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-ink">{row.category}</span>
                <span className="h-2 w-2 rounded-full" style={{ background: CATEGORY_COLORS[row.category] ?? "#94a3b8" }} />
              </div>
              <div className="mono mt-2 text-lg text-violet">{formatNumber(row.cases, 0)}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                <span className="chip">{formatNumber(row.events, 0)} terms</span>
                <span className="chip chip-coral">{formatPercent(row.serious_rate)} serious</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Top reported events" description="Frequency first; the serious-outcome share is a report-level descriptor.">
        <div className="card overflow-hidden">
          <div className="max-h-[520px] overflow-auto scroll-thin">
            <table className="table">
              <thead className="sticky top-0 z-10 bg-white">
                <tr>
                  <th>Event (PT)</th>
                  <th>Category</th>
                  <th>Cases</th>
                  <th>Serious</th>
                  <th>Serious rate</th>
                  <th>Death / LT</th>
                </tr>
              </thead>
              <tbody>
                {events.top.slice(0, 80).map((row) => (
                  <tr key={row.event}>
                    <td className="text-[11px] text-ink">{row.event}</td>
                    <td className="text-[10px] text-muted">{row.category}</td>
                    <td className="mono text-[10px]">{formatNumber(row.cases, 0)}</td>
                    <td className="mono text-[10px]">{formatNumber(row.serious_cases, 0)}</td>
                    <td className="mono text-[10px] text-coral">{formatPercent(row.serious_rate)}</td>
                    <td className="mono text-[10px] text-amber">{formatNumber(row.death_lt_cases, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Callout tone="violet" title="Why not just use MedDRA SOC?">
          MedDRA is a licensed terminology. The public FAERS extracts include PT strings but not the full SOC dictionary.
          The dashboard uses a transparent keyword crosswalk and does not redistribute MedDRA files.
        </Callout>
        <Callout tone="amber" title="The category is a communication aid">
          “Cardiac” is not a validated endpoint, and “Other” is large. The category is useful for navigation, not for
          statistical inference or regulatory classification.
        </Callout>
      </div>

      <div className="mt-6">
        <MethodNote title="Event competition and masking">
          A report with many events contributes to many pairs. Highly reported events can mask rarer ones, and the same
          event can be coded differently across reporters. The table reports counts and serious shares; it does not
          adjust for event competition.
        </MethodNote>
      </div>
    </div>
  );
}
