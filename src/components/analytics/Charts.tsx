"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, XAxis, YAxis,
} from "recharts";
import { fmtCompact, fmtInt, fmtMoney, fmtMoneyShort, fmtNum, fmtPct } from "@/lib/money";

export type ValueKind = "money" | "int" | "num";
export const PALETTE = ["#4f46e5", "#0ea5e9", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#14b8a6", "#6366f1", "#84cc16", "#64748b"];
const TT = { borderRadius: 12, border: "1px solid #e4e4e7", fontSize: 12 };
const AX = { fontSize: 11, stroke: "#a1a1aa", tickLine: false, axisLine: false } as const;
const fmtV = (v: number, kind: ValueKind, cur: string) => (kind === "money" ? fmtMoney(v, cur, 0) : kind === "num" ? fmtNum(v) : fmtInt(v));
const fmtAxis = (v: number, kind: ValueKind, cur: string) => (kind === "money" ? fmtMoneyShort(v, cur) : fmtCompact(v));
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);


/** Kapsayıcı genişliğini izler (eksen etiketlerinin sığıp sığmadığına karar vermek için) */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    setW(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const CHAR_PX = 6.2; // 11px yazı tipinde ortalama karakter genişliği
const wrapWords = (s: string, max: number) => {
  const lines: string[] = [];
  let cur = "";
  for (const w of s.split(/\s+/)) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= max) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
};
export type TickMode = { mode: "flat" | "wrap" | "angle"; height: number; maxChars: number };
/** Kategori ekseninde uzun etiketler: sığarsa düz, 2 satıra sığarsa alt alta, yoksa eğik yazılır */
export function tickMode(labels: string[], plotWidth: number): TickMode {
  const n = Math.max(1, labels.length);
  const slot = plotWidth > 0 ? plotWidth / n : 80;
  const perLine = Math.max(3, Math.floor((slot - 6) / CHAR_PX));
  const longest = labels.reduce((m, l) => Math.max(m, String(l).length), 0);
  if (longest <= perLine) return { mode: "flat", height: 24, maxChars: perLine };
  const fits2 = labels.every((l) => { const ls = wrapWords(String(l), perLine); return ls.length <= 2 && ls.every((x) => x.length <= perLine); });
  if (fits2) return { mode: "wrap", height: 40, maxChars: perLine };
  const maxChars = 22;
  const len = Math.min(longest, maxChars);
  return { mode: "angle", height: Math.round(16 + len * CHAR_PX * 0.64), maxChars };
}
type TickProps = { x?: number; y?: number; payload?: { value: string } };
export function SmartTick({ x = 0, y = 0, payload, tm, fill = "#a1a1aa" }: TickProps & { tm: TickMode; fill?: string }) {
  const v = String(payload?.value ?? "");
  if (tm.mode === "angle") {
    return (
      <g transform={`translate(${x},${y + 4})`}>
        <title>{v}</title>
        <text transform="rotate(-40)" textAnchor="end" dominantBaseline="central" fontSize={11} fill={fill}>{cut(v, tm.maxChars)}</text>
      </g>
    );
  }
  const lines = tm.mode === "wrap" ? wrapWords(v, tm.maxChars) : [v];
  return (
    <g transform={`translate(${x},${y + 4})`}>
      <title>{v}</title>
      <text textAnchor="middle" fontSize={11} fill={fill}>
        {lines.map((l, i) => <tspan key={i} x={0} dy={i === 0 ? "0.71em" : "1.2em"}>{l}</tspan>)}
      </text>
    </g>
  );
}

/** Aylık ciro (sütun) + fatura sayısı (çizgi) */
export function ComboTrend({ data, currency, height = 300, barKey = "revenue", barName = "Ciro (KDV hariç)", lineKey = "invoices", lineName = "Fatura" }: {
  data: Record<string, string | number>[]; currency: string; height?: number; barKey?: string; barName?: string; lineKey?: string; lineName?: string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="gBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4f46e5" stopOpacity={0.95} /><stop offset="100%" stopColor="#4f46e5" stopOpacity={0.45} /></linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#a1a1aa33" />
          <XAxis dataKey="label" {...AX} interval="preserveStartEnd" minTickGap={12} />
          <YAxis yAxisId="l" {...AX} width={64} tickFormatter={(v) => fmtAxis(v, "money", currency)} />
          <YAxis yAxisId="r" orientation="right" {...AX} width={36} allowDecimals={false} />
          <Tooltip contentStyle={TT} cursor={{ fill: "rgba(254,79,17,0.06)" }} formatter={(v, n, it) => [it.dataKey === barKey ? fmtMoney(Number(v), currency, 0) : fmtInt(Number(v)), n]} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Bar yAxisId="l" dataKey={barKey} name={barName} fill="url(#gBar)" radius={[6, 6, 0, 0]} animationDuration={900} />
          <Line yAxisId="r" type="monotone" dataKey={lineKey} name={lineName} stroke="#0ea5e9" strokeWidth={2.5} dot={{ r: 3 }} animationDuration={1200} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export type RankItem = { label: string; value: number; href?: string; sub?: string; color?: string };
/** Yatay sıralama grafiği; çubuğa tıklayınca ilgili ayrıntıya gider */
export function RankBar({ data, kind, currency = "TL", color = "#4f46e5", name = "Değer", labelWidth = 190, rowHeight = 30 }: {
  data: RankItem[]; kind: ValueKind; currency?: string; color?: string; name?: string; labelWidth?: number; rowHeight?: number;
}) {
  const router = useRouter();
  const height = Math.max(120, 24 + data.length * rowHeight);
  return (
    <div style={{ height }} className="w-full" data-testid="rank-bar">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 72, left: 0, bottom: 0 }} barCategoryGap={6}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#a1a1aa33" />
          <XAxis type="number" {...AX} tickFormatter={(v) => fmtAxis(v, kind, currency)} hide />
          <YAxis type="category" dataKey="label" {...AX} width={labelWidth} interval={0} tickFormatter={(v: string) => cut(v, Math.round(labelWidth / 6.4))} />
          <Tooltip contentStyle={TT} cursor={{ fill: "rgba(254,79,17,0.06)" }} formatter={(v) => [fmtV(Number(v), kind, currency), name]} labelFormatter={(l, p) => { const s = p?.[0]?.payload?.sub; return s ? `${l} · ${s}` : l; }} />
          <Bar dataKey="value" name={name} radius={[0, 6, 6, 0]} animationDuration={900} cursor={data.some((d) => d.href) ? "pointer" : undefined}
            onClick={(d: { payload?: RankItem }) => { if (d?.payload?.href) router.push(d.payload.href, { scroll: false }); }}>
            {data.map((d, i) => <Cell key={i} fill={d.color ?? color} fillOpacity={1 - Math.min(0.55, i * (0.55 / Math.max(1, data.length)))} />)}
            <LabelList dataKey="value" position="right" fontSize={11} fill="#71717a" formatter={(v: number) => fmtAxis(v, kind, currency)} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Halka grafik: ortada toplam, üstüne gelince dilim büyür */
export function Donut({ data, kind, currency = "TL", centerLabel = "Toplam", height = 260 }: { data: RankItem[]; kind: ValueKind; currency?: string; centerLabel?: string; height?: number }) {
  const [active, setActive] = useState<number | undefined>(undefined);
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const shown = active !== undefined ? data[active] : null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <div style={{ height }} className="relative w-full min-w-[180px] max-w-[260px] flex-1">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="88%" paddingAngle={2} animationDuration={1000} activeIndex={active}
              activeShape={(p: object) => <Sector {...(p as Record<string, unknown>)} outerRadius={Number((p as { outerRadius: number }).outerRadius) + 6} />}
              onMouseEnter={(_, i) => setActive(i)} onMouseLeave={() => setActive(undefined)} stroke="none">
              {data.map((d, i) => <Cell key={i} fill={d.color ?? PALETTE[i % PALETTE.length]} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-zinc-500">{shown ? cut(shown.label, 18) : centerLabel}</div>
            <div className="text-lg font-semibold tabular-nums">{fmtAxis(shown ? shown.value : total, kind, currency)}</div>
            {shown && <div className="text-xs text-zinc-500">{fmtPct(shown.value / total)}</div>}
          </div>
        </div>
      </div>
      <ul className="min-w-[12rem] flex-1 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <motion.li key={d.label} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}
            onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(undefined)}
            className={`flex items-center gap-2 rounded-lg px-2 py-1 ${active === i ? "bg-zinc-100 dark:bg-zinc-800" : ""}`}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color ?? PALETTE[i % PALETTE.length] }} />
            <span className="min-w-0 flex-1 truncate" title={d.label}>{d.href ? <a href={d.href} className="hover:underline">{d.label}</a> : d.label}</span>
            <span className="tabular-nums text-zinc-500">{fmtPct(d.value / total)}</span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export type Series = { key: string; name: string; color?: string };
/** Çok serili aylık eğilim (çizgi) */
export function MultiLine({ data, series, kind, currency = "TL", height = 300 }: { data: Record<string, string | number>[]; series: Series[]; kind: ValueKind; currency?: string; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#a1a1aa33" />
          <XAxis dataKey="label" {...AX} interval="preserveStartEnd" minTickGap={12} />
          <YAxis {...AX} width={56} tickFormatter={(v) => fmtAxis(v, kind, currency)} />
          <Tooltip contentStyle={TT} formatter={(v, n) => [fmtV(Number(v), kind, currency), n]} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} formatter={(v: string) => cut(v, 34)} />
          {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color ?? PALETTE[i % PALETTE.length]} strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} animationDuration={1200 + i * 120} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Yığılmış aylık sütunlar (aile kırılımı vb.) */
export function StackedBars({ data, series, kind, currency = "TL", height = 300 }: { data: Record<string, string | number>[]; series: Series[]; kind: ValueKind; currency?: string; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#a1a1aa33" />
          <XAxis dataKey="label" {...AX} interval="preserveStartEnd" minTickGap={12} />
          <YAxis {...AX} width={56} tickFormatter={(v) => fmtAxis(v, kind, currency)} />
          <Tooltip contentStyle={TT} cursor={{ fill: "rgba(254,79,17,0.06)" }} formatter={(v, n) => [fmtV(Number(v), kind, currency), n]} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
          {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.name} stackId="a" fill={s.color ?? PALETTE[i % PALETTE.length]} radius={i === series.length - 1 ? [4, 4, 0, 0] : 0} animationDuration={900} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Dikey sütunlar (dağılım/histogram). Uzun kategori adları alt alta ya da eğik yazılır, tam adı ipucunda görünür. */
export function ColumnBars({ data, kind, currency = "TL", name = "Değer", color = "#0ea5e9", height = 260 }: { data: RankItem[]; kind: ValueKind; currency?: string; name?: string; color?: string; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const yW = 48;
  const tm = tickMode(data.map((d) => d.label), w - yW - 12);
  // Sütun başı değer etiketleri dar sütunlarda birbirine biner; o zaman yalnızca ipucunda gösterilir
  const showValues = w === 0 || (w - yW - 12) / Math.max(1, data.length) >= (kind === "money" ? 52 : 30);
  return (
    <div ref={ref} style={{ height: height + Math.max(0, tm.height - 24) }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 16, right: 8, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#a1a1aa33" />
          <XAxis dataKey="label" {...AX} interval={0} height={tm.height} tick={(p: TickProps) => <SmartTick {...p} tm={tm} />} />
          <YAxis {...AX} width={yW} tickFormatter={(v) => fmtAxis(v, kind, currency)} />
          <Tooltip contentStyle={TT} cursor={{ fill: "rgba(14,165,233,0.06)" }} formatter={(v) => [fmtV(Number(v), kind, currency), name]} />
          <Bar dataKey="value" name={name} fill={color} radius={[6, 6, 0, 0]} animationDuration={900}>
            {showValues && <LabelList dataKey="value" position="top" fontSize={10} fill="#71717a" formatter={(v: number) => fmtAxis(v, kind, currency)} />}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** KPI kartı içi minik eğilim */
export function Sparkline({ data, color = "#4f46e5" }: { data: number[]; color?: string }) {
  const d = data.map((v, i) => ({ i, v }));
  const id = `sp${color.replace("#", "")}`;
  return (
    <div className="h-10 w-full">
      <ResponsiveContainer>
        <AreaChart data={d} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.35} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${id})`} animationDuration={1400} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
