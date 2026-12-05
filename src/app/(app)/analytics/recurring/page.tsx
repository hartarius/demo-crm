import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { avgInterval, customerRows, customerRowsAllTime, isRegular, lostInfo, monthly, REGULAR_MIN_INVOICES, REGULAR_MIN_MONTHS } from "@/lib/analytics/sales";
import { fmtPct } from "@/lib/money";
import type { SP } from "@/lib/erp-view";
import { ColumnBars, StackedBars } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, Kpi, loadCtx, Panel, tabHref } from "../shared";

export const metadata = { title: "Recurring customers · Analytics" };
const DAY = 86_400_000;
const ym = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);
const FREQ = [
  { label: "1 invoice", min: 1, max: 1 }, { label: "2", min: 2, max: 2 }, { label: "3–5", min: 3, max: 5 },
  { label: "6–10", min: 6, max: 10 }, { label: "11–20", min: 11, max: 20 }, { label: "21–50", min: 21, max: 50 }, { label: "50+", min: 51, max: Infinity },
];

export default async function Regulars({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Recurring customers";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { currency: cur, period } = ctx;
  const [rows, life, months] = await Promise.all([customerRows(ctx.f), customerRowsAllTime(cur, period.to), monthly(ctx.f)]);
  const lifeBy = new Map(life.map((c) => [c.key, c]));
  const href = (key: string) => tabHref("/analytics/customers", ctx, { customer: key });

  const regular = rows.filter(isRegular).sort((a, b) => b.invoices - a.invoices);
  const regularRev = regular.reduce((s, c) => s + c.revenue, 0);
  const totalRev = rows.reduce((s, c) => s + c.revenue, 0) || 1;
  const newcomers = rows.filter((c) => (lifeBy.get(c.key)?.first ?? c.first) >= period.from);
  const repeat = rows.filter((c) => c.invoices >= 2).length;
  // Lost customers: computed against the period end, across all history
  const lost = life.map((c) => ({ c, l: lostInfo(c, period.to) })).filter((x) => x.l.lost).sort((a, b) => b.c.revenue - a.c.revenue);

  const firstMonth = new Map<string, number>();
  for (const c of life) { const m = ym(c.first); firstMonth.set(m, (firstMonth.get(m) ?? 0) + 1); }
  const byMonth = new Map(months.map((m) => [m.month, m]));
  const cohort = monthsBetween(period.fromDay, period.toDay).map((m) => {
    const active = byMonth.get(m)?.customers ?? 0;
    const fresh = Math.min(active, firstMonth.get(m) ?? 0);
    return { label: monthLabel(m), new: fresh, repeat: active - fresh };
  });
  const freq = FREQ.map((b) => ({ label: b.label, value: rows.filter((c) => c.invoices >= b.min && c.invoices <= b.max).length }));

  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Recurring customers" value={regular.length} foot={<span className="text-xs text-zinc-500">{fmtPct(regularRev / totalRev)} of revenue</span>} testId="kpi-regular" />
        <Kpi label="Repeat purchase rate" value={repeat / Math.max(1, rows.length)} kind="pct" delay={0.05} foot={<span className="text-xs text-zinc-500">customers with ≥ 2 invoices</span>} />
        <Kpi label="New customers" value={newcomers.length} delay={0.1} foot={<span className="text-xs text-zinc-500">first purchase in this period</span>} />
        <Kpi label="Possibly lost" value={lost.length} delay={0.15} foot={<span className="text-xs text-zinc-500">overdue by their own habit</span>} testId="kpi-lost" />
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Monthly active customers: new / repeat" subtitle="New = first purchase ever landed that month">
          <StackedBars data={cohort} series={[{ key: "repeat", name: "Repeat", color: "#8b5cf6" }, { key: "new", name: "New", color: "#4f46e5" }]} kind="int" />
        </Panel>
        <Panel title="Purchase frequency distribution" subtitle="Customer count by invoice count in the period" delay={0.05}>
          <ColumnBars data={freq} kind="int" name="Customers" color="#10b981" height={300} />
        </Panel>
      </div>
      <Panel title="Recurring customers" subtitle={`At least ${REGULAR_MIN_INVOICES} invoices and purchases in at least ${REGULAR_MIN_MONTHS} distinct months in the period`} className="mb-5" testId="table-regular">
        <DataTable fileName={`recurring-customers-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} initialSort={{ key: "invoices", dir: "desc" }}
          cols={[{ key: "name", label: "Customer", href: "href" }, { key: "city", label: "Province" }, { key: "invoices", label: "Invoices", type: "int" }, { key: "months", label: "Months", type: "int" }, { key: "interval", label: "Avg interval (days)", type: "num" }, { key: "last", label: "Last purchase", type: "date" }, { key: "next", label: "Expected purchase", type: "date" }, { key: "revenue", label: "Revenue", type: "money" }]}
          rows={regular.map((c) => { const i = avgInterval(c); return { name: c.name, href: href(c.key), city: c.city, invoices: c.invoices, months: c.activeMonths, interval: i === null ? null : Math.round(i), last: c.last.toISOString(), next: i === null ? null : new Date(c.last.getTime() + i * DAY).toISOString(), revenue: c.revenue }; })} />
      </Panel>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Customers that may be lost" subtitle="Purchases on at least 3 distinct days, average interval ≤ 120 days, and no purchase for max(90 days, 2.5 × interval) · revenue across all time" testId="table-lost">
          <DataTable fileName={`lost-customers-${period.toDay}-${cur}`} currency={cur} limit={15} initialSort={{ key: "revenue", dir: "desc" }}
            cols={[{ key: "name", label: "Customer", href: "href" }, { key: "city", label: "Province" }, { key: "last", label: "Last purchase", type: "date" }, { key: "since", label: "Days", type: "int" }, { key: "interval", label: "Avg interval", type: "int" }, { key: "revenue", label: "Revenue (all time)", type: "money" }]}
            rows={lost.map(({ c, l }) => ({ name: c.name, href: href(c.key), city: c.city, last: c.last.toISOString(), since: l.daysSince, interval: l.interval === null ? null : Math.round(l.interval), revenue: c.revenue }))} />
        </Panel>
        <Panel title="New customers" subtitle="First purchase fell inside the selected period" delay={0.05}>
          <DataTable fileName={`new-customers-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} limit={15} initialSort={{ key: "revenue", dir: "desc" }}
            cols={[{ key: "name", label: "Customer", href: "href" }, { key: "city", label: "Province" }, { key: "first", label: "First purchase", type: "date" }, { key: "invoices", label: "Invoices", type: "int" }, { key: "revenue", label: "Revenue", type: "money" }]}
            rows={newcomers.map((c) => ({ name: c.name, href: href(c.key), city: c.city, first: c.first.toISOString(), invoices: c.invoices, revenue: c.revenue }))} />
        </Panel>
      </div>
    </AnalyticsShell>
  );
}
