"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export function StatusDonut({ data }: { data: { name: string; value: number; color: string }[] }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  return (
    <div className="relative h-48 w-full">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data.length ? data : [{ name: "Kayıt yok", value: 1, color: "#a1a1aa40" }]} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={2} animationDuration={900} stroke="none">
            {(data.length ? data : [{ color: "#a1a1aa40" }]).map((d, i) => <Cell key={i} fill={d.color} />)}
          </Pie>
          {data.length > 0 && <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-2xl font-semibold tabular-nums">{total.toLocaleString("tr-TR")}</div>
          <div className="text-xs text-zinc-500">{total === 0 ? "henüz iş kaydı yok" : "iş"}</div>
        </div>
      </div>
    </div>
  );
}
