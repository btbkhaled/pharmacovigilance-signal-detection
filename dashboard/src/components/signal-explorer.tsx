"use client";

import { useMemo, useState } from "react";
import { Download, Filter, Search, ShieldAlert, X } from "lucide-react";

import { MiniStat } from "@/components/ui";
import { overview, signals } from "@/lib/data";
import type { SignalRow } from "@/lib/types";
import { CATEGORY_COLORS, cn, formatNumber, formatRor, formatRorCi } from "@/lib/utils";

const TIERS = [
  { key: "all", label: "All rows" },
  { key: "priority", label: "Priority" },
  { key: "safety", label: "Safety signal" },
  { key: "indication", label: "Indication-flagged" },
];

function tier(row: SignalRow) {
  if (row.priority_signal) return "priority";
  if (row.safety_signal) return "safety";
  if (row.signal) return "statistical";
  return "indication";
}

function tierLabel(row: SignalRow) {
  if (row.priority_signal) return "PRIORITY";
  if (row.safety_signal) return "SAFETY";
  if (row.indication_confounded) return "INDICATION";
  if (row.signal) return "STATISTICAL";
  return "PAIR";
}

function tierChip(row: SignalRow) {
  if (row.priority_signal) return "chip chip-coral";
  if (row.safety_signal) return "chip chip-violet";
  if (row.indication_confounded) return "chip";
  return "chip chip-amber";
}

export function SignalExplorer() {
  const [query, setQuery] = useState("");
  const [drug, setDrug] = useState("all");
  const [category, setCategory] = useState("all");
  const [activeTier, setActiveTier] = useState("all");
  const [selected, setSelected] = useState<SignalRow | null>(signals.rows[0] ?? null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return signals.rows
      .filter((row) => (drug === "all" ? true : row.drug === drug))
      .filter((row) => (category === "all" ? true : row.category === category))
      .filter((row) => {
        if (activeTier === "all") return true;
        if (activeTier === "priority") return row.priority_signal;
        if (activeTier === "safety") return row.safety_signal;
        if (activeTier === "indication") return row.indication_confounded;
        return true;
      })
      .filter((row) => (needle ? `${row.drug} ${row.event}`.toLowerCase().includes(needle) : true))
      .slice(0, 150);
  }, [query, drug, category, activeTier]);

  const exportCsv = () => {
    const header = ["drug", "event", "category", "a", "drug_total", "event_total", "ror", "ror_low", "prr", "qvalue", "tier"];
    const lines = [header.join(",")].concat(
      filtered.map((row) =>
        [row.drug, `"${row.event.replaceAll('"', '""')}"`, row.category, row.a, row.drug_total, row.event_total, row.ror, row.ror_low, row.prr, row.qvalue, tier(row)].join(","),
      ),
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "signal-desk-filtered.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
      <div className="card overflow-hidden">
        <div className="border-b border-line p-4">
          <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
            <label className="relative min-w-0 flex-1 lg:min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search drug or event…"
                className="input pl-9"
                aria-label="Search drug or event"
              />
            </label>
            <select value={drug} onChange={(event) => setDrug(event.target.value)} className="input shrink-0" style={{ width: 170, flex: "0 0 170px" }} aria-label="Filter by drug">
              <option value="all">All panel drugs</option>
              {signals.drugs.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="input shrink-0" style={{ width: 190, flex: "0 0 190px" }} aria-label="Filter by category">
              <option value="all">All categories</option>
              {signals.categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            <button type="button" onClick={exportCsv} className="btn h-[38px] shrink-0 text-[11px]">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Filter className="mr-1 h-3 w-3 text-muted" />
            {TIERS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTier(item.key)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[10px] transition",
                  activeTier === item.key ? "border-violet bg-violetsoft text-violet" : "border-line bg-white text-muted hover:border-violet/40",
                )}
              >
                {item.label}
              </button>
            ))}
            <span className="ml-auto text-[10px] text-muted">{filtered.length} shown · {formatNumber(signals.total_pairs, 0)} pairs total</span>
          </div>
        </div>

        <div className="max-h-[610px] overflow-auto scroll-thin">
          <table className="table">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                <th>Drug</th>
                <th>Event</th>
                <th>Category</th>
                <th>a</th>
                <th>ROR (95% CI)</th>
                <th>PRR</th>
                <th>q</th>
                <th>Tier</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, index) => (
                <tr
                  key={`${row.drug}-${row.event}-${index}`}
                  className={cn("cursor-pointer", selected?.drug === row.drug && selected?.event === row.event && "bg-violetsoft/60")}
                  onClick={() => setSelected(row)}
                >
                  <td className="mono text-[10px] font-medium text-violet">{row.drug}</td>
                  <td className="max-w-[260px] text-[11px] text-ink">{row.event}</td>
                  <td className="text-[10px] text-muted">{row.category}</td>
                  <td className="mono text-[10px]">{formatNumber(row.a, 0)}</td>
                  <td className="mono text-[10px] text-coral">
                    {formatRor(row.ror)} <span className="text-muted">({formatRorCi(row.ror_low, row.ror_high)})</span>
                  </td>
                  <td className="mono text-[10px] text-violet">{formatNumber(row.prr, 2)}</td>
                  <td className="mono whitespace-nowrap text-[10px] text-muted">{row.qvalue < 1e-8 ? "<1e-8" : formatNumber(row.qvalue, 5)}</td>
                  <td><span className={tierChip(row)}>{tierLabel(row)}</span></td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[11px] text-muted">
                    No rows match this filter. The explorer carries the top 5,000 priority/safety rows, not all 170,742
                    pairs.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3">
        {selected ? (
          <>
            <div className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="eyebrow">Selected pair</div>
                  <h2 className="display mt-1 text-[1.35rem] leading-tight text-ink">{selected.event}</h2>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span className="chip chip-violet">{selected.drug}</span>
                    <span className="chip" style={{ borderColor: `${CATEGORY_COLORS[selected.category] ?? "#94a3b8"}55`, color: CATEGORY_COLORS[selected.category] ?? "#64748b" }}>
                      {selected.category}
                    </span>
                  </div>
                </div>
                <button type="button" className="btn h-7 w-7 p-0" onClick={() => setSelected(null)} aria-label="Clear selection">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <MiniStat label="ROR" value={formatNumber(selected.ror, 2)} tone="coral" />
                <MiniStat label="PRR" value={formatNumber(selected.prr, 2)} tone="violet" />
                <MiniStat label="Reports (a)" value={formatNumber(selected.a, 0)} tone="ink" />
                <MiniStat label="Expected" value={formatNumber((selected.drug_total * selected.event_total) / Math.max(1, Number(overview.summary.total_cases)), 1)} tone="amber" />
              </div>
              <div className="mt-3 space-y-2">
                <div className="rounded-lg border border-line bg-paper/60 px-3 py-2.5">
                  <div className="text-[9px] uppercase tracking-[0.12em] text-muted">2 × 2 table</div>
                  <div className="mono mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]">
                    <span>a = {formatNumber(selected.a, 0)}</span>
                    <span>b = {formatNumber(selected.drug_total - selected.a, 0)}</span>
                    <span>c = {formatNumber(selected.event_total - selected.a, 0)}</span>
                    <span>d = {formatNumber(Number(overview.summary.total_cases) - selected.a - (selected.drug_total - selected.a) - (selected.event_total - selected.a), 0)}</span>
                  </div>
                </div>
                {selected.indication_confounded ? (
                  <div className="flex items-start gap-2 rounded-lg border border-amber/25 bg-ambersoft/60 px-3 py-2.5 text-[10px] text-amber">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>This event also appears as a reported indication for the same drug. It is a confounding flag, not a safety conclusion.</span>
                  </div>
                ) : null}
                <p className="text-[10px] leading-relaxed text-muted">
                  ROR compares the odds of the event in reports mentioning the drug with the odds in reports not
                  mentioning it. It is a reporting disproportionality, not a risk ratio.
                </p>
              </div>
            </div>
            <div className="card p-4">
              <div className="text-[9px] uppercase tracking-[0.14em] text-muted">How to read this</div>
              <ul className="mt-2 space-y-2">
                {[
                  `a = ${formatNumber(selected.a, 0)} reports mention both ${selected.drug} and “${selected.event}”.`,
                  `The drug appears in ${formatNumber(selected.drug_total, 0)} deduplicated panel cases.`,
                  `The event appears in ${formatNumber(selected.event_total, 0)} cases across the panel.`,
                  selected.priority_signal
                    ? "This pair passes the stronger priority threshold (a ≥ 20, ROR025 ≥ 3, PRR ≥ 10, q < 0.01)."
                    : selected.safety_signal
                      ? "This pair passes the statistical signal flag and is not indication-confounded, but not the stronger priority thresholds."
                      : "This pair is shown for transparency but does not pass the safety-signal filters.",
                ].map((line) => (
                  <li key={line} className="flex gap-2 text-[10px] leading-relaxed text-muted">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="card p-5 text-[11px] leading-relaxed text-muted">
            Select a row to inspect its 2 × 2 table, indication flag and interpretation.
          </div>
        )}
      </div>
    </div>
  );
}
