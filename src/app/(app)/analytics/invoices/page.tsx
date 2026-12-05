import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, bucketLabel, customerRows, invoiceBuckets, isService, kpis, largestInvoices, monthly, productMonthly } from "@/lib/analytics/sales";
import { FAMILY_COLORS } from "@/lib/analytics/product-families";
import type { SP } from "@/lib/erp-view";
import { ColumnBars, ComboTrend, RankBar } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, Kpi, loadCtx, Panel, tabHref } from "../shared";

export const metadata = { title: "Invoice analysis · Analytics" };

export default async function Invoices({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Invoice analysis";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { currency: cur, period } = ctx;
  const [k, kp, months, buckets, prods, custs, big] = await Promise.all([kpis(ctx.f), kpis(ctx.prev), monthly(ctx.f), invoiceBuckets(ctx.f), productMonthly(ctx.f), customerRows(ctx.f), largestInvoices(ctx.f, 15)]);
  const byMonth = new Map(months.map((m) => [m.month, m]));
  const ms = monthsBetween(period.fromDay, period.toDay);
  const trend = ms.map((m) => { const r = byMonth.get(m); return { label: monthLabel(m), revenue: r?.revenue ?? 0, invoices: r?.invoices ?? 0, avg: r && r.invoices ? r.revenue / r.invoices : 0 }; });
  const products = aggregateProducts(prods).filter((p) => !isService(p)).sort((a, b) => b.invoices - a.invoices);
  const topCust = [...custs].sort((a, b) => b.invoices - a.invoices);
  const perMonth = k.invoices / Math.max(1, ms.length);

  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Invoices" value={k.invoices} prev={kp.invoices} />
        <Kpi label="Average invoice (net)" value={k.avgInvoice} kind="money" currency={cur} prev={kp.avgInvoice} delay={0.05} />
        <Kpi label="Invoices per month" value={perMonth} kind="num" delay={0.1} foot={<span className="text-xs text-zinc-500">{ms.length} months</span>} />
        <Kpi label="Total incl. VAT" value={k.gross} kind="money" currency={cur} delay={0.15} foot={<span className="text-xs text-zinc-500">VAT {new Intl.NumberFormat("en-US", { style: "currency", currency: cur === "TL" ? "TRY" : cur, maximumFractionDigits: 0 }).format(k.vat)}</span>} />
      </div>
      <Panel title="Monthly invoice count and revenue" className="mb-5" testId="panel-invoice-trend">
        <ComboTrend data={trend} currency={cur} />
      </Panel>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Invoice amount distribution" subtitle={`Invoice count by net amount bracket (${cur})`}>
          <ColumnBars data={buckets.map((b) => ({ label: bucketLabel(b.bucket), value: b.invoices }))} kind="int" name="Invoices" />
        </Panel>
        <Panel title="Average invoice per month" delay={0.05}>
          <ColumnBars data={trend.map((t) => ({ label: t.label, value: t.avg }))} kind="money" currency={cur} name="Average" color="#f59e0b" />
        </Panel>
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Products on the most invoices" subtitle="Invoice count per product · excluding services">
          <RankBar data={products.slice(0, 12).map((p) => ({ label: p.name, value: p.invoices, color: FAMILY_COLORS[p.cls.family] }))} kind="int" name="Invoices" labelWidth={230} />
        </Panel>
        <Panel title="Customers with the most invoices" subtitle="Click a bar: details" delay={0.05}>
          <RankBar data={topCust.slice(0, 12).map((c) => ({ label: c.name, value: c.invoices, href: tabHref("/analytics/customers", ctx, { customer: c.key }) }))} kind="int" name="Invoices" color="#8b5cf6" labelWidth={230} />
        </Panel>
      </div>
      <Panel title="Largest invoices" testId="table-largest">
        <DataTable fileName={`largest-invoices-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} limit={15}
          cols={[{ key: "date", label: "Date", type: "date" }, { key: "doc", label: "Document" }, { key: "customer", label: "Customer", href: "href" }, { key: "city", label: "Province" }, { key: "lines", label: "Lines", type: "int" }, { key: "net", label: "Net", type: "money" }, { key: "total", label: "Incl. VAT", type: "money" }]}
          rows={big.map((s) => ({ date: s.date.toISOString(), doc: s.documentNo ?? "—", customer: s.customerName, href: s.customerId ? `/customers/${s.customerId}` : null, city: s.city, lines: s._count.items, net: s.netAmount ? Number(s.netAmount) : null, total: s.totalAmount ? Number(s.totalAmount) : null }))} />
      </Panel>
    </AnalyticsShell>
  );
}
