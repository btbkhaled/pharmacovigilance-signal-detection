"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartTooltip } from "./chart-tooltip";

export interface Series {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
  strokeWidth?: number;
}

export function LineChart({
  data,
  series,
  xKey = "x",
  height = 280,
  xFormatter,
  yFormatter,
  showLegend = true,
  domain,
}: {
  data: any[];
  series: Series[];
  xKey?: string;
  height?: number;
  xFormatter?: (value: string | number) => string;
  yFormatter?: (value: number) => string;
  showLegend?: boolean;
  domain?: [number | "auto", number | "auto"];
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsLineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <CartesianGrid stroke="#d5dfda" strokeDasharray="2 4" vertical={false} />
        <XAxis
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          tickFormatter={xFormatter ? (value: number) => xFormatter(value) : undefined}
          minTickGap={20}
          padding={{ left: 8, right: 8 }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={(value: number) => (yFormatter ? yFormatter(value) : String(value))}
          domain={domain ?? ["auto", "auto"]}
        />
        <Tooltip content={(props: any) => <ChartTooltip {...props} formatter={yFormatter} />} />
        {showLegend ? <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: 11 }} /> : null}
        {series.map((item) => (
          <Line
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.label}
            stroke={item.color}
            strokeWidth={item.strokeWidth ?? 2}
            strokeDasharray={item.dashed ? "4 4" : undefined}
            dot={false}
            activeDot={{ r: 3.5, strokeWidth: 0 }}
            connectNulls
          />
        ))}
      </RechartsLineChart>
    </ResponsiveContainer>
  );
}
