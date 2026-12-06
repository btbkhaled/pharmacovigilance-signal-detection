"use client";

interface TooltipEntry {
  color?: string;
  name?: string | number;
  value?: string | number;
  dataKey?: string | number;
}

export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  formatter?: (value: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label !== undefined ? (
        <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{String(label)}</div>
      ) : null}
      <div className="space-y-0.5">
        {payload.map((entry, index) => (
          <div key={`${String(entry.dataKey)}-${index}`} className="flex items-center justify-between gap-3 text-[11px]">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
              {entry.name}
            </span>
            <span className="mono text-ink">
              {formatter ? formatter(Number(entry.value)) : Number(entry.value).toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
