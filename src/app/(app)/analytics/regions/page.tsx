import { cityRows } from "@/lib/analytics/sales";
import type { SP } from "@/lib/erp-view";
import { Donut, RankBar } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, Kpi, loadCtx, OptionChips, Panel } from "../shared";

export const metadata = { title: "Region breakdown · Analytics" };
const PATH = "/analytics/regions";
const NO_CITY = "No province specified";

export default async function Regions({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Region breakdown";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { sp, currency: cur, period } = ctx;
  const metric = sp.metric === "invoices" ? "invoices" : sp.metric === "customers" ? "customers" : "revenue";
  const v = (c: { revenue: number; invoices: number; customers: number }) => (metric === "invoices" ? c.invoices : metric === "customers" ? c.customers : c.revenue);
  const rows = (await cityRows(ctx.f)).map((c) => ({ ...c, label: c.city ?? NO_CITY })).sort((a, b) => v(b) - v(a));
  const named = rows.filter((c) => c.city);
  const total = { revenue: rows.reduce((s, c) => s + c.revenue, 0) || 1, invoices: rows.reduce((s, c) => s + c.invoices, 0) || 1 };
  const top5 = named.slice(0, 5);
  const rest = rows.filter((c) => !top5.includes(c));
  const kind = metric === "revenue" ? "money" : "int";
  const name = metric === "revenue" ? "Revenue" : metric === "invoices" ? "Invoices" : "Customers";
  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Provinces sold to" value={named.length} />
        <Kpi label="Strongest province" value={named[0]?.revenue ?? 0} kind="money" currency={cur} delay={0.05} foot={<span className="text-xs text-zinc-500">{named[0]?.city ?? "—"}</span>} />
        <Kpi label="Top 5 provinces' revenue share" value={total.revenue ? top5.reduce((s, c) => s + c.revenue, 0) / total.revenue : 0} kind="pct" delay={0.1} foot={<span className="text-xs text-zinc-500">of period revenue</span>} />
        <Kpi label="Invoices without a province" value={rows.find((c) => !c.city)?.invoices ?? 0} delay={0.15} foot={<span className="text-xs text-zinc-500">no province in the ERP record</span>} />
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title={`By province · ${name.toLowerCase()}`} subtitle="Top 25 provinces" testId="panel-cities"
          action={<OptionChips ctx={ctx} path={PATH} param="metric" value={metric} options={[{ value: "revenue", label: "Revenue" }, { value: "invoices", label: "Invoices" }, { value: "customers", label: "Customers" }]} />}>
          <RankBar data={named.slice(0, 25).map((c) => ({ label: c.label, value: v(c) }))} kind={kind} currency={cur} color="#0ea5e9" name={name} labelWidth={110} rowHeight={26} />
        </Panel>
        <Panel title="Share distribution" subtitle={`Top 5 provinces and the rest · ${name.toLowerCase()}`} delay={0.05}>
          <Donut data={[...top5.map((c) => ({ label: c.label, value: v(c) })), { label: "Other provinces", value: rest.reduce((s, c) => s + v(c), 0), color: "#a1a1aa" }]} kind={kind} currency={cur} />
        </Panel>
      </div>
      <Panel title="All provinces" delay={0.1}>
        <DataTable fileName={`regions-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} initialSort={{ key: metric === "invoices" ? "invoices" : metric === "customers" ? "customers" : "revenue", dir: "desc" }} testId="table-cities"
          cols={[{ key: "city", label: "Province" }, { key: "revenue", label: "Revenue", type: "money" }, { key: "share", label: "Revenue share", type: "pct" }, { key: "invoices", label: "Invoices", type: "int" }, { key: "customers", label: "Customers", type: "int" }, { key: "avg", label: "Avg invoice", type: "money" }]}
          rows={rows.map((c) => ({ city: c.label, revenue: c.revenue, share: c.revenue / total.revenue, invoices: c.invoices, customers: c.customers, avg: c.revenue / c.invoices }))} />
      </Panel>
    </AnalyticsShell>
  );
}
