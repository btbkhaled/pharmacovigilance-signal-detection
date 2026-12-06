"use client";

import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartTooltip } from "./chart-tooltip";

export function AreaChart({
  data,
  series,
  xKey = "x",
  height = 280,
  xFormatter,
  yFormatter,
  band,
  showLegend = true,
}: {
  data: any[];
  series: Array<{ key: string; label: string; color: string; dashed?: boolean }>;
  xKey?: string;
  height?: number;
  xFormatter?: (value: string | number) => string;
  yFormatter?: (value: number) => string;
  band?: { lowKey: string; highKey: string; color: string };
  showLegend?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsAreaChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <defs>
          {series.map((item) => (
            <linearGradient key={item.key} id={`grad-${item.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={item.color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={item.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid stroke="#d5dfda" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickFormatter={xFormatter ? (value: number) => xFormatter(value) : undefined} minTickGap={20} />
        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(value: number) => (yFormatter ? yFormatter(value) : String(value))} />
        <Tooltip content={(props: any) => <ChartTooltip {...props} formatter={yFormatter} />} />
        {showLegend ? <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: 11 }} /> : null}
        {band ? (
          <>
            <Area
              type="monotone"
              dataKey={band.highKey}
              stroke="none"
              fill={band.color}
              fillOpacity={0.12}
              isAnimationActive={false}
              legendType="none"
              name="90% interval"
            />
            <Area
              type="monotone"
              dataKey={band.lowKey}
              stroke="none"
              fill="#ffffff"
              fillOpacity={1}
              isAnimationActive={false}
              legendType="none"
              name=""
            />
          </>
        ) : null}
        {series.map((item) => (
          <Area
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.label}
            stroke={item.color}
            strokeWidth={2}
            strokeDasharray={item.dashed ? "4 4" : undefined}
            fill={`url(#grad-${item.key})`}
            dot={false}
            activeDot={{ r: 3.5, strokeWidth: 0 }}
            connectNulls
          />
        ))}
      </RechartsAreaChart>
    </ResponsiveContainer>
  );
}
