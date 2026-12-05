"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Props = {
  data: Record<string, string | number>[];
  bots: { key: string; name: string; color: string }[];
};

export function ActivityChart({ data, bots }: Props) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-zinc-200 dark:text-zinc-800" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} interval="preserveStartEnd" minTickGap={16} stroke="#a1a1aa" />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} stroke="#a1a1aa" />
          <Tooltip
            cursor={{ fill: "rgba(254,79,17,0.06)" }}
            contentStyle={{ borderRadius: 12, border: "1px solid #e4e4e7", fontSize: 12 }}
          />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          {bots.map((b, i) => (
            <Bar key={b.key} dataKey={b.key} name={b.name} stackId="a" fill={b.color} radius={i === bots.length - 1 ? [4, 4, 0, 0] : 0} animationDuration={900} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
