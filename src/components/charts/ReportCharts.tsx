"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, LineChart as LineIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartTable } from "@/lib/md-tables";
import { SmartTick, tickMode, useWidth } from "@/components/analytics/Charts";

const PALETTE = ["#4f46e5", "#2563eb", "#16a34a", "#9333ea", "#db2777", "#0891b2", "#ca8a04", "#64748b"];

function defaultVisible(t: ChartTable): string[] {
  // Do not stack series with wildly different scales from the start (e.g. ms vs seconds)
  const max = (k: string) => Math.max(0, ...t.data.map((d) => Math.abs(Number(d[k] ?? 0))));
  const first = max(t.series[0].key) || 1;
  const vis = t.series.filter((s) => {
    const m = max(s.key);
    return m === 0 || (m / first <= 20 && first / (m || 1) <= 20 && (t.unit[s.key] ?? "") === (t.unit[t.series[0].key] ?? ""));
  });
  return vis.map((s) => s.key);
}

function ChartCard({ table, index }: { table: ChartTable; index: number }) {
  const [kind, setKind] = useState<"bar" | "line">(table.kind);
  const [visible, setVisible] = useState<string[]>(() => defaultVisible(table));
  const colors = useMemo(() => Object.fromEntries(table.series.map((s, i) => [s.key, PALETTE[i % PALETTE.length]])), [table]);
  const horizontal = kind === "bar" && table.data.some((d) => String(d.label).length > 14);
  const [boxRef, boxW] = useWidth<HTMLDivElement>();
  const tm = tickMode(table.data.map((d) => String(d.label)), boxW - 60);
  const height = horizontal ? Math.min(560, 60 + table.data.length * 30) : 280 + (kind === "bar" ? Math.max(0, tm.height - 24) : 0);
  const toggle = (k: string) => setVisible((v) => (v.includes(k) ? (v.length > 1 ? v.filter((x) => x !== k) : v) : [...v, k]));
  const fmt = (v: unknown, key: string) => `${new Intl.NumberFormat("en-US").format(Number(v))}${table.unit[key] ? " " + table.unit[key] : ""}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      className="card p-5"
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{table.title}</h3>
          <p className="text-xs text-zinc-500">Generated automatically from a table in the report · {table.data.length} rows</p>
        </div>
        <div className="flex rounded-xl border border-zinc-200 p-0.5 dark:border-zinc-700">
          <button onClick={() => setKind("bar")} className={`rounded-lg p-1.5 ${kind === "bar" ? "bg-zinc-100 dark:bg-zinc-800" : ""}`} aria-label="Bar chart"><BarChart3 className="h-4 w-4" /></button>
          <button onClick={() => setKind("line")} className={`rounded-lg p-1.5 ${kind === "line" ? "bg-zinc-100 dark:bg-zinc-800" : ""}`} aria-label="Line chart"><LineIcon className="h-4 w-4" /></button>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {table.series.map((s) => (
          <button
            key={s.key}
            onClick={() => toggle(s.key)}
            className={`chip border transition ${visible.includes(s.key) ? "border-transparent text-white" : "border-zinc-200 text-zinc-500 dark:border-zinc-700"}`}
            style={visible.includes(s.key) ? { background: colors[s.key] } : undefined}
          >
            {s.label}{table.unit[s.key] ? ` (${table.unit[s.key]})` : ""}
          </button>
        ))}
      </div>
      <div ref={boxRef} style={{ height }} className="w-full">
        <ResponsiveContainer>
          {kind === "bar" ? (
            <BarChart data={table.data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 4, right: 12, left: horizontal ? 8 : -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#a1a1aa33" horizontal={!horizontal} vertical={horizontal} />
              {/* Recharts does not recognize axes inside a Fragment; they must be direct children */}
              <XAxis
                type={horizontal ? "number" : "category"}
                dataKey={horizontal ? undefined : "label"}
                fontSize={11} stroke="#a1a1aa" tickLine={false} axisLine={false}
                interval={horizontal ? undefined : 0}
                height={horizontal ? undefined : tm.height}
                tick={horizontal ? undefined : (p: object) => <SmartTick {...p} tm={tm} />}
              />
              <YAxis
                type={horizontal ? "category" : "number"}
                dataKey={horizontal ? "label" : undefined}
                width={horizontal ? 180 : 60}
                fontSize={11} stroke="#a1a1aa" tickLine={false} axisLine={false}
                tickFormatter={horizontal ? (v: string) => (String(v).length > 28 ? String(v).slice(0, 27) + "…" : v) : undefined}
              />
              <Tooltip formatter={(v, n, item) => [fmt(v, String(item.dataKey)), n]} contentStyle={{ borderRadius: 12, fontSize: 12 }} cursor={{ fill: "rgba(254,79,17,0.06)" }} />
              {table.series.filter((s) => visible.includes(s.key)).map((s) => (
                <Bar key={s.key} dataKey={s.key} name={s.label} fill={colors[s.key]} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} animationDuration={800} />
              ))}
            </BarChart>
          ) : (
            <LineChart data={table.data} margin={{ top: 4, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#a1a1aa33" vertical={false} />
              <XAxis dataKey="label" fontSize={11} stroke="#a1a1aa" tickLine={false} axisLine={false} tickFormatter={(v: string) => (v.length > 14 ? v.slice(0, 13) + "…" : v)} />
              <YAxis fontSize={11} stroke="#a1a1aa" tickLine={false} axisLine={false} />
              <Tooltip formatter={(v, n, item) => [fmt(v, String(item.dataKey)), n]} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              {table.series.filter((s) => visible.includes(s.key)).map((s) => (
                <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={colors[s.key]} strokeWidth={2.5} dot={{ r: 3 }} animationDuration={900} connectNulls />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

export function ReportCharts({ tables }: { tables: ChartTable[] }) {
  const [open, setOpen] = useState(true);
  if (!tables.length) return null;
  return (
    <section className="mb-8">
      <button onClick={() => setOpen((o) => !o)} className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
        <BarChart3 className="h-4 w-4 text-brand-500" /> Charts ({tables.length}) {open ? "· hide" : "· show"}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-1 gap-4 overflow-hidden xl:grid-cols-2">
            {tables.map((t, i) => <ChartCard key={t.id} table={t} index={i} />)}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
