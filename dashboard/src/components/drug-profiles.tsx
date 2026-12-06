"use client";

import { useMemo, useState } from "react";
import { Activity, Pill, ShieldAlert } from "lucide-react";

import { ScatterChart } from "@/components/charts/scatter-chart";
import { MiniStat } from "@/components/ui";
import { drugs } from "@/lib/data";
import { CATEGORY_COLORS, cn, formatNumber, formatPercent, formatRor } from "@/lib/utils";

export function DrugProfiles() {
  const [selected, setSelected] = useState(drugs[0]?.drug ?? "");
  const profile = useMemo(() => drugs.find((item) => item.drug === selected) ?? drugs[0], [selected]);
  const maxRor = Math.max(...(profile?.signals.map((signal) => signal.ror) ?? [1]), 1);
  const scatter = (profile?.signals ?? []).map((signal) => ({
    x: Math.log2(Math.max(signal.ror, 1)),
    y: Math.log10(Math.max(signal.a, 1)),
    event: signal.event,
    tier: signal.priority_signal ? "priority" : signal.safety_signal ? "safety" : "other",
  }));
  const colors = scatter.map((row) => (row.tier === "priority" ? "#e11d48" : row.tier === "safety" ? "#5b21b6" : "#b45309"));

  return (
    <div className="grid gap-4 xl:grid-cols-[230px_minmax(0,1fr)]">
      <div className="card p-3">
        <div className="px-1 pb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">Panel · {drugs.length} drugs</div>
        <div className="max-h-[620px] space-y-1 overflow-auto scroll-thin pr-1">
          {drugs.map((item) => (
            <button
              key={item.drug}
              type="button"
              onClick={() => setSelected(item.drug)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition",
                item.drug === selected ? "border-violet/30 bg-violetsoft text-violet" : "border-transparent text-muted hover:border-line hover:bg-paper/60",
              )}
            >
              <span className="truncate text-[10px] font-medium">{item.drug}</span>
              <span className="mono shrink-0 text-[9px] opacity-70">{formatNumber(item.cases, 0)}</span>
            </button>
          ))}
        </div>
      </div>

      {profile ? (
        <div className="min-w-0 space-y-4">
          <div className="card p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="eyebrow">Drug safety profile</div>
                <h2 className="display mt-1 text-[2rem] text-ink">{profile.drug}</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="chip chip-teal">{formatNumber(profile.cases)} panel cases</span>
                  {profile.median_age ? <span className="chip">median age {formatNumber(profile.median_age, 1)} y</span> : null}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-2">
                <MiniStat label="Serious" value={formatPercent(profile.serious_rate)} tone="coral" />
                <MiniStat label="Death / LT" value={formatPercent(profile.death_lt_rate)} tone="amber" />
              </div>
            </div>
            <div className="mt-4 grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-2">
                {(profile.signals ?? []).slice(0, 8).map((signal) => (
                  <div key={signal.event} className="rounded-lg border border-line bg-paper/50 px-3 py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-medium text-ink">{signal.event}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span className="chip text-[8px]" style={{ borderColor: `${CATEGORY_COLORS[signal.category] ?? "#94a3b8"}55`, color: CATEGORY_COLORS[signal.category] ?? "#64748b" }}>
                            {signal.category}
                          </span>
                          {signal.indication_confounded ? <span className="chip chip-amber text-[8px]">INDICATION</span> : null}
                          {signal.priority_signal ? <span className="chip chip-coral text-[8px]">PRIORITY</span> : null}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="mono text-[12px] text-coral">{formatRor(signal.ror)}</div>
                        <div className="text-[8px] uppercase tracking-[0.1em] text-muted">ROR</div>
                      </div>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-coral" style={{ width: `${Math.max(3, (signal.ror / maxRor) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                <div className="rounded-lg border border-line bg-white/60 p-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-3.5 w-3.5 text-violet" />
                    <div className="text-[10px] font-semibold text-ink">Signal map</div>
                  </div>
                  <ScatterChart
                    data={scatter}
                    xKey="x"
                    yKey="y"
                    xLabel="log₂(ROR)"
                    yLabel="log₁₀(a)"
                    height={220}
                    colors={colors}
                    xFormatter={(value) => value.toFixed(1)}
                    yFormatter={(value) => value.toFixed(1)}
                  />
                </div>
                <div className="flex items-start gap-2 rounded-lg border border-amber/25 bg-ambersoft/60 px-3 py-2.5 text-[10px] leading-relaxed text-amber">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    This profile is descriptive. A high serious-report proportion can reflect the drug’s indication,
                    reporting channel or era, not the drug’s risk.
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h3 className="text-[13px] font-semibold text-ink">All top profile signals</h3>
              <p className="text-[10px] text-muted">Priority and safety rows for this drug, ranked by the dashboard priority score.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Category</th>
                    <th>a</th>
                    <th>ROR</th>
                    <th>ROR025</th>
                    <th>PRR</th>
                    <th>q</th>
                    <th>Flag</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.signals.map((signal) => (
                    <tr key={signal.event}>
                      <td className="text-[11px] text-ink">{signal.event}</td>
                      <td className="text-[10px] text-muted">{signal.category}</td>
                      <td className="mono text-[10px]">{formatNumber(signal.a, 0)}</td>
                      <td className="mono text-[10px] text-coral">{formatRor(signal.ror)}</td>
                      <td className="mono text-[10px]">{formatNumber(signal.ror_low, 2)}</td>
                      <td className="mono text-[10px] text-violet">{formatNumber(signal.prr, 2)}</td>
                      <td className="mono text-[10px] text-muted">{signal.qvalue < 1e-8 ? "<1e-8" : formatNumber(signal.qvalue, 5)}</td>
                      <td>
                        {signal.priority_signal ? <span className="chip chip-coral">PRIORITY</span> : signal.indication_confounded ? <span className="chip">INDICATION</span> : <span className="chip chip-violet">SAFETY</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="card p-5 text-sm text-muted">No profile data.</div>
      )}
    </div>
  );
}
