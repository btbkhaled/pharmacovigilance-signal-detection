"use client";

import { cn } from "@/lib/utils";

function formatValue(value: number, mode: "integer" | "decimal"): string {
  return mode === "integer" ? String(Math.round(value)) : value.toFixed(2);
}

export function Heatmap({
  rows,
  columns,
  values,
  format = "decimal",
  color = "#0e6b5c",
  height = 320,
  showZero = false,
}: {
  rows: string[];
  columns: string[];
  values: Record<string, Record<string, number>>;
  format?: "integer" | "decimal";
  color?: string;
  height?: number;
  showZero?: boolean;
}) {
  const all = rows.flatMap((row) => columns.map((column) => Math.abs(values[row]?.[column] ?? 0)));
  const max = Math.max(...all, 0.0001);
  return (
    <div className="overflow-x-auto scroll-thin" style={{ maxHeight: height }}>
      <div className="min-w-[500px]">
        <div className="grid" style={{ gridTemplateColumns: `120px repeat(${columns.length}, minmax(48px, 1fr))` }}>
          <div />
          {columns.map((column) => (
            <div key={column} className="px-1 pb-2 text-center text-[9px] font-medium uppercase tracking-[0.08em] text-muted">
              {column}
            </div>
          ))}
          {rows.map((row) => (
            <div key={row} className="contents">
              <div className="flex items-center border-t border-line/70 pr-2 text-[10px] text-muted">{row}</div>
              {columns.map((column) => {
                const value = values[row]?.[column] ?? 0;
                const opacity = Math.max(0.04, Math.abs(value) / max);
                return (
                  <div
                    key={`${row}-${column}`}
                    className="group relative m-0.5 grid h-9 place-items-center rounded-sm border border-white/60 text-[10px] text-ink/80 transition hover:ring-1 hover:ring-ink/30"
                    style={{ background: `${color}${Math.round(opacity * 180).toString(16).padStart(2, "0")}` }}
                    title={`${row} × ${column}: ${formatValue(value, format)}`}
                  >
                    {value !== 0 || showZero ? formatValue(value, format) : "·"}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HeatmapLegend({ color = "#0e6b5c", low = "Low", high = "High" }: { color?: string; low?: string; high?: string }) {
  return (
    <div className="flex items-center gap-2 text-[10px] text-muted">
      <span>{low}</span>
      <span className="h-2 w-24 rounded-full" style={{ background: `linear-gradient(90deg, ${color}10, ${color})` }} />
      <span>{high}</span>
    </div>
  );
}

export function MiniHeatmap({ values, labels, color = "#0e6b5c" }: { values: number[]; labels: string[]; color?: string }) {
  const max = Math.max(...values, 0.0001);
  return (
    <div className="flex gap-1">
      {values.map((value, index) => (
        <div key={labels[index]} className="group relative flex-1">
          <div
            className={cn("h-8 rounded-sm")}
            style={{ background: `${color}${Math.round(Math.max(0.06, value / max) * 200).toString(16).padStart(2, "0")}` }}
            title={`${labels[index]}: ${value}`}
          />
          <div className="mt-1 truncate text-center text-[8px] text-muted">{labels[index]}</div>
        </div>
      ))}
    </div>
  );
}
