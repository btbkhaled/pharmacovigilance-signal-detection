"use client";

import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart as RechartsScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

import { ChartTooltip } from "./chart-tooltip";

export function ScatterChart({
  data,
  xKey,
  yKey,
  zKey,
  xLabel,
  yLabel,
  height = 280,
  color = "#0f766e",
  xFormatter,
  yFormatter,
  colors,
  diagonal = false,
}: {
  data: any[];
  xKey: string;
  yKey: string;
  zKey?: string;
  xLabel?: string;
  yLabel?: string;
  height?: number;
  color?: string;
  xFormatter?: (value: number) => string;
  yFormatter?: (value: number) => string;
  colors?: string[];
  diagonal?: boolean;
}) {
  const allValues = data.flatMap((row) => [Number(row[xKey] ?? 0), Number(row[yKey] ?? 0)]);
  const minValue = Math.min(...allValues, 0);
  const maxValue = Math.max(...allValues, 1);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsScatterChart margin={{ top: 8, right: 14, bottom: 10, left: 2 }}>
        <CartesianGrid stroke="#d5dfda" strokeDasharray="2 4" />
        <XAxis
          type="number"
          dataKey={xKey}
          name={xLabel}
          tickLine={false}
          axisLine={false}
          tickFormatter={xFormatter ? (value: number) => xFormatter(value) : undefined}
          label={xLabel ? { value: xLabel, position: "insideBottom", offset: -4, fontSize: 10, fill: "#5b6f6b" } : undefined}
        />
        <YAxis
          type="number"
          dataKey={yKey}
          name={yLabel}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={yFormatter ? (value: number) => yFormatter(value) : undefined}
          label={yLabel ? { value: yLabel, angle: -90, position: "insideLeft", fontSize: 10, fill: "#5b6f6b" } : undefined}
        />
        {zKey ? <ZAxis type="number" dataKey={zKey} range={[20, 120]} /> : null}
        {diagonal ? (
          <ReferenceLine
            segment={[
              { x: minValue, y: minValue },
              { x: maxValue, y: maxValue },
            ]}
            stroke="#bdcbc6"
            strokeDasharray="4 4"
            ifOverflow="extendDomain"
          />
        ) : null}
        <Tooltip content={(props: any) => <ChartTooltip {...props} />} />
        <Scatter data={data} fill={color} fillOpacity={0.7}>
          {colors ? data.map((_, index) => <Cell key={index} fill={colors[index % colors.length] ?? color} />) : null}
        </Scatter>
      </RechartsScatterChart>
    </ResponsiveContainer>
  );
}
