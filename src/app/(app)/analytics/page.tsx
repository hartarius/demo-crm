import { Banknote, FileText, Trophy, Users } from "lucide-react";
import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, customerRows, customerSegments, cityRows, groupBy, isService, kpis, monthly, productMonthly } from "@/lib/analytics/sales";
import { FAMILY_COLORS } from "@/lib/analytics/product-families";
import { fmtInt, fmtMoney } from "@/lib/money";
import type { SP } from "@/lib/erp-view";
import { FadeIn } from "@/components/Motion";
import { ComboTrend, Donut, RankBar } from "@/components/analytics/Charts";
import { AnalyticsShell, Kpi, loadCtx, MoreLink, Panel, tabHref } from "./shared";

export const metadata = { title: "Analytics" };

export default async function AnalyticsOverview({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title="Analytics">{null}</AnalyticsShell>;
  const { f, prev, currency: cur, period } = ctx;
  const [k, kp, months, prodRows, custs, cities, segs] = await Promise.all([
    kpis(f), kpis(prev), monthly(f), productMonthly(f), customerRows(f), cityRows(f), customerSegments(f),
  ]);
  const products = aggregateProducts(prodRows);
  const goods = products.filter((p) => !isService(p));
  const topQty = [...goods].sort((a, b) => b.qty - a.qty);
  const byMonth = new Map(months.map((m) => [m.month, m]));
  const trend = monthsBetween(period.fromDay, period.toDay).map((m) => ({ label: monthLabel(m), revenue: byMonth.get(m)?.revenue ?? 0, invoices: byMonth.get(m)?.invoices ?? 0 }));
  const fams = groupBy(products, (p) => p.cls.family).sort((a, b) => b.revenue - a.revenue);
  const topCust = [...custs].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  const topCity = cities.filter((c) => c.city).slice(0, 10);

  return (
    <AnalyticsShell ctx={ctx} title="Analytics">
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="kpis">
        <Kpi label="Total revenue" value={k.revenue} kind="money" currency={cur} prev={kp.revenue} icon={<Banknote className="h-4 w-4 text-brand-500" />} testId="kpi-revenue" />
        <Kpi label="Invoices" value={k.invoices} prev={kp.invoices} icon={<FileText className="h-4 w-4 text-sky-500" />} delay={0.05} testId="kpi-invoices" />
        <Kpi label="Unique customers" value={k.customers} prev={kp.customers} icon={<Users className="h-4 w-4 text-violet-500" />} delay={0.1} testId="kpi-customers" />
        <Kpi label="Average invoice" value={k.avgInvoice} kind="money" currency={cur} prev={kp.avgInvoice} delay={0.15} testId="kpi-avg" />
      </div>
      {topQty[0] && (
        <FadeIn delay={0.2} className="card mb-5 flex flex-wrap items-center gap-3 p-4" data-testid="kpi-top-product">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/10"><Trophy className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">Best-selling product (by units, excluding services)</div>
            <div className="truncate font-semibold">{topQty[0].name}</div>
          </div>
          <div className="text-right text-sm tabular-nums">
            <div className="font-semibold">{fmtInt(topQty[0].qty)} pcs</div>
            <div className="text-xs text-zinc-500">{fmtMoney(topQty[0].revenue, cur, 0)} · {fmtInt(topQty[0].invoices)} invoices</div>
          </div>
        </FadeIn>
      )}

      <Panel title="Monthly revenue and invoice count" subtitle="Bars: revenue excl. VAT · line: invoice count" className="mb-5" testId="panel-trend">
        <ComboTrend data={trend} currency={cur} />
      </Panel>

      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Revenue by product family" subtitle="Line net" action={<MoreLink href={tabHref("/analytics/families", ctx)}>Products / models</MoreLink>} delay={0.05}>
          <Donut data={fams.map((g) => ({ label: g.key, value: g.revenue, color: FAMILY_COLORS[g.key] }))} kind="money" currency={cur} />
        </Panel>
        <Panel title="Customer segments" subtitle="ERP class 1 · revenue" action={<MoreLink href={tabHref("/analytics/customers", ctx)}>Customers</MoreLink>} delay={0.1}>
          <Donut data={segs.map((s) => ({ label: s.segment, value: s.revenue }))} kind="money" currency={cur} />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Top 10 products" subtitle="By units · excluding services" action={<MoreLink href={tabHref("/analytics/products", ctx)}>View all</MoreLink>}>
          <RankBar data={topQty.slice(0, 10).map((p) => ({ label: p.name, value: p.qty, sub: p.cls.family }))} kind="num" name="Units" />
        </Panel>
        <Panel title="Top 10 customers by revenue" subtitle="Click a bar: what that customer bought" action={<MoreLink href={tabHref("/analytics/customers", ctx)}>View all</MoreLink>} delay={0.05}>
          <RankBar data={topCust.map((c) => ({ label: c.name, value: c.revenue, sub: c.city ?? undefined, href: tabHref("/analytics/customers", ctx, { customer: c.key }) }))} kind="money" currency={cur} color="#8b5cf6" name="Revenue" />
        </Panel>
        <Panel title="Revenue by province" subtitle="Top 10 provinces" action={<MoreLink href={tabHref("/analytics/regions", ctx)}>Regions</MoreLink>} className="lg:col-span-2" delay={0.1}>
          <RankBar data={topCity.map((c) => ({ label: c.city!, value: c.revenue, sub: `${fmtInt(c.invoices)} invoices` }))} kind="money" currency={cur} color="#0ea5e9" name="Revenue" labelWidth={110} />
        </Panel>
      </div>
    </AnalyticsShell>
  );
}
