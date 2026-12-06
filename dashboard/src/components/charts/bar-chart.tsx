"use client";

import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartTooltip } from "./chart-tooltip";
import type { Series } from "./line-chart";

export function BarChart({
  data,
  series,
  xKey = "x",
  height = 280,
  layout = "horizontal",
  stacked = false,
  xFormatter,
  yFormatter,
  showLegend = false,
  colors,
}: {
  data: any[];
  series: Series[];
  xKey?: string;
  height?: number;
  layout?: "horizontal" | "vertical";
  stacked?: boolean;
  xFormatter?: (value: string | number) => string;
  yFormatter?: (value: number) => string;
  showLegend?: boolean;
  colors?: string[];
}) {
  const vertical = layout === "vertical";
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} layout={layout} margin={{ top: 8, right: 14, bottom: 4, left: vertical ? 8 : 0 }}>
        <CartesianGrid stroke="#d5dfda" strokeDasharray="2 4" vertical={vertical} horizontal={!vertical} />
        {vertical ? <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(value: number) => (yFormatter ? yFormatter(value) : String(value))} /> : <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickFormatter={xFormatter ? (value: number) => xFormatter(value) : undefined} />}
        {vertical ? <YAxis type="category" dataKey={xKey} tickLine={false} axisLine={false} width={112} /> : <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(value: number) => (yFormatter ? yFormatter(value) : String(value))} />}
        <Tooltip content={(props: any) => <ChartTooltip {...props} formatter={yFormatter} />} />
        {showLegend ? <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: 11 }} /> : null}
        {series.map((item, index) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            name={item.label}
            stackId={stacked ? "stack" : undefined}
            fill={item.color}
            radius={stacked ? 0 : [3, 3, 0, 0]}
          >
            {colors && !stacked
              ? data.map((_, cellIndex) => <Cell key={cellIndex} fill={colors[cellIndex % colors.length]} />)
              : null}
          </Bar>
        ))}
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
