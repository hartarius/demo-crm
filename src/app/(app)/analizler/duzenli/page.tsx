import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { avgInterval, customerRows, customerRowsAllTime, isRegular, lostInfo, monthly, REGULAR_MIN_INVOICES, REGULAR_MIN_MONTHS } from "@/lib/analytics/sales";
import { fmtPct } from "@/lib/money";
import type { SP } from "@/lib/erp-view";
import { ColumnBars, StackedBars } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, Kpi, loadCtx, Panel, tabHref } from "../shared";

export const metadata = { title: "Düzenli müşteriler · Analizler" };
const DAY = 86_400_000;
const ym = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
const FREQ = [
  { label: "1 fatura", min: 1, max: 1 }, { label: "2", min: 2, max: 2 }, { label: "3–5", min: 3, max: 5 },
  { label: "6–10", min: 6, max: 10 }, { label: "11–20", min: 11, max: 20 }, { label: "21–50", min: 21, max: 50 }, { label: "50+", min: 51, max: Infinity },
];

export default async function Regulars({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Düzenli müşteriler";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { currency: cur, period } = ctx;
  const [rows, life, months] = await Promise.all([customerRows(ctx.f), customerRowsAllTime(cur, period.to), monthly(ctx.f)]);
  const lifeBy = new Map(life.map((c) => [c.key, c]));
  const href = (key: string) => tabHref("/analizler/musteriler", ctx, { musteri: key });

  const regular = rows.filter(isRegular).sort((a, b) => b.invoices - a.invoices);
  const regularRev = regular.reduce((s, c) => s + c.revenue, 0);
  const totalRev = rows.reduce((s, c) => s + c.revenue, 0) || 1;
  const newcomers = rows.filter((c) => (lifeBy.get(c.key)?.first ?? c.first) >= period.from);
  const repeat = rows.filter((c) => c.invoices >= 2).length;
  // Kaybedilenler: dönem sonuna göre, tüm geçmiş üzerinden
  const lost = life.map((c) => ({ c, l: lostInfo(c, period.to) })).filter((x) => x.l.lost).sort((a, b) => b.c.revenue - a.c.revenue);

  const firstMonth = new Map<string, number>();
  for (const c of life) { const m = ym(c.first); firstMonth.set(m, (firstMonth.get(m) ?? 0) + 1); }
  const byMonth = new Map(months.map((m) => [m.month, m]));
  const cohort = monthsBetween(period.fromDay, period.toDay).map((m) => {
    const active = byMonth.get(m)?.customers ?? 0;
    const fresh = Math.min(active, firstMonth.get(m) ?? 0);
    return { label: monthLabel(m), yeni: fresh, tekrar: active - fresh };
  });
  const freq = FREQ.map((b) => ({ label: b.label, value: rows.filter((c) => c.invoices >= b.min && c.invoices <= b.max).length }));

  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Düzenli müşteri" value={regular.length} foot={<span className="text-xs text-zinc-500">cironun {fmtPct(regularRev / totalRev)}’i</span>} testId="kpi-regular" />
        <Kpi label="Tekrar alım oranı" value={repeat / Math.max(1, rows.length)} kind="pct" delay={0.05} foot={<span className="text-xs text-zinc-500">müşterilerin ≥ 2 faturası var</span>} />
        <Kpi label="Yeni müşteri" value={newcomers.length} delay={0.1} foot={<span className="text-xs text-zinc-500">ilk alımı bu dönemde</span>} />
        <Kpi label="Kaybedilmiş olabilir" value={lost.length} delay={0.15} foot={<span className="text-xs text-zinc-500">alışkanlığına göre gecikmiş</span>} testId="kpi-lost" />
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Aylık aktif müşteri: yeni / tekrar eden" subtitle="Yeni = tüm geçmişteki ilk alımı o ay">
          <StackedBars data={cohort} series={[{ key: "tekrar", name: "Tekrar eden", color: "#8b5cf6" }, { key: "yeni", name: "Yeni", color: "#4f46e5" }]} kind="int" />
        </Panel>
        <Panel title="Alım sıklığı dağılımı" subtitle="Dönemdeki fatura sayısına göre müşteri adedi" delay={0.05}>
          <ColumnBars data={freq} kind="int" name="Müşteri" color="#10b981" height={300} />
        </Panel>
      </div>
      <Panel title="Düzenli müşteriler" subtitle={`Dönemde en az ${REGULAR_MIN_INVOICES} fatura ve en az ${REGULAR_MIN_MONTHS} farklı ayda alım`} className="mb-5" testId="table-regular">
        <DataTable fileName={`duzenli-musteriler-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} initialSort={{ key: "invoices", dir: "desc" }}
          cols={[{ key: "name", label: "Müşteri", href: "href" }, { key: "city", label: "İl" }, { key: "invoices", label: "Fatura", type: "int" }, { key: "months", label: "Ay", type: "int" }, { key: "interval", label: "Ort. aralık (gün)", type: "num" }, { key: "last", label: "Son alım", type: "date" }, { key: "next", label: "Beklenen alım", type: "date" }, { key: "revenue", label: "Ciro", type: "money" }]}
          rows={regular.map((c) => { const i = avgInterval(c); return { name: c.name, href: href(c.key), city: c.city, invoices: c.invoices, months: c.activeMonths, interval: i === null ? null : Math.round(i), last: c.last.toISOString(), next: i === null ? null : new Date(c.last.getTime() + i * DAY).toISOString(), revenue: c.revenue }; })} />
      </Panel>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Kaybedilmiş olabilecek müşteriler" subtitle="En az 3 farklı günde alım, ortalama aralık ≤ 120 gün ve son alımdan bu yana max(90 gün, 2,5 × aralık) geçmiş · ciro tüm zamanlar" testId="table-lost">
          <DataTable fileName={`kayip-musteriler-${period.toDay}-${cur}`} currency={cur} limit={15} initialSort={{ key: "revenue", dir: "desc" }}
            cols={[{ key: "name", label: "Müşteri", href: "href" }, { key: "city", label: "İl" }, { key: "last", label: "Son alım", type: "date" }, { key: "since", label: "Gün", type: "int" }, { key: "interval", label: "Ort. aralık", type: "int" }, { key: "revenue", label: "Ciro (tümü)", type: "money" }]}
            rows={lost.map(({ c, l }) => ({ name: c.name, href: href(c.key), city: c.city, last: c.last.toISOString(), since: l.daysSince, interval: l.interval === null ? null : Math.round(l.interval), revenue: c.revenue }))} />
        </Panel>
        <Panel title="Yeni müşteriler" subtitle="İlk alımı seçili dönemde olanlar" delay={0.05}>
          <DataTable fileName={`yeni-musteriler-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} limit={15} initialSort={{ key: "revenue", dir: "desc" }}
            cols={[{ key: "name", label: "Müşteri", href: "href" }, { key: "city", label: "İl" }, { key: "first", label: "İlk alım", type: "date" }, { key: "invoices", label: "Fatura", type: "int" }, { key: "revenue", label: "Ciro", type: "money" }]}
            rows={newcomers.map((c) => ({ name: c.name, href: href(c.key), city: c.city, first: c.first.toISOString(), invoices: c.invoices, revenue: c.revenue }))} />
        </Panel>
      </div>
    </AnalyticsShell>
  );
}
