import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, isService, productMonthly } from "@/lib/analytics/sales";
import { FAMILY_COLORS } from "@/lib/analytics/product-families";
import type { SP } from "@/lib/erp-view";
import { MultiLine, RankBar } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, loadCtx, OptionChips, Panel } from "../shared";

export const metadata = { title: "Top products · Analytics" };
const PATH = "/analytics/products";

export default async function TopProducts({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Top products";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { sp, currency: cur, period } = ctx;
  const metric = sp.metric === "revenue" ? "revenue" : "qty";
  const top = [10, 20, 50].includes(Number(sp.top)) ? Number(sp.top) : 10;
  const withServices = sp.services === "1";
  const keep = { metric: sp.metric, top: sp.top, services: sp.services };

  const all = aggregateProducts(await productMonthly(ctx.f));
  const rows = (withServices ? all : all.filter((p) => !isService(p))).sort((a, b) => (metric === "revenue" ? b.revenue - a.revenue : b.qty - a.qty));
  const totalQty = rows.reduce((s, p) => s + p.qty, 0) || 1;
  const totalRev = rows.reduce((s, p) => s + p.revenue, 0) || 1;
  const val = (p: (typeof rows)[number]) => (metric === "revenue" ? p.revenue : p.qty);

  const months = monthsBetween(period.fromDay, period.toDay);
  const five = rows.slice(0, 5);
  const trend = months.map((m) => Object.fromEntries([["label", monthLabel(m)], ...five.map((p, i) => [`p${i}`, metric === "revenue" ? p.months[m]?.revenue ?? 0 : p.months[m]?.qty ?? 0])]));

  const controls = (
    <div className="flex flex-wrap gap-2">
      <OptionChips ctx={ctx} path={PATH} param="metric" value={metric} extra={keep} options={[{ value: "qty", label: "Units" }, { value: "revenue", label: "Revenue" }]} />
      <OptionChips ctx={ctx} path={PATH} param="top" value={String(top)} extra={keep} options={[{ value: "10", label: "Top 10" }, { value: "20", label: "Top 20" }, { value: "50", label: "Top 50" }]} />
      <OptionChips ctx={ctx} path={PATH} param="services" value={withServices ? "1" : "0"} extra={keep} options={[{ value: "0", label: "Excl. services" }, { value: "1", label: "Incl. services" }]} />
    </div>
  );

  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <Panel title={`Top ${top} products · by ${metric === "revenue" ? "revenue" : "units"}`} subtitle={`${rows.length.toLocaleString("en-US")} distinct products sold`} action={controls} className="mb-5" testId="panel-top-products">
        <RankBar data={rows.slice(0, top).map((p) => ({ label: p.name, value: val(p), sub: p.cls.family, color: FAMILY_COLORS[p.cls.family] }))} kind={metric === "revenue" ? "money" : "num"} currency={cur} name={metric === "revenue" ? "Revenue" : "Units"} labelWidth={260} rowHeight={top > 20 ? 24 : 30} />
      </Panel>
      <Panel title="Monthly trend of the top 5 products" subtitle={metric === "revenue" ? "Monthly revenue" : "Monthly units"} className="mb-5" delay={0.05}>
        <MultiLine data={trend} series={five.map((p, i) => ({ key: `p${i}`, name: p.name }))} kind={metric === "revenue" ? "money" : "num"} currency={cur} />
      </Panel>
      <Panel title="All products" subtitle="Click a column header to sort" delay={0.1}>
        <DataTable fileName={`products-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} testId="table-products"
          initialSort={{ key: metric === "revenue" ? "revenue" : "qty", dir: "desc" }}
          cols={[
            { key: "rank", label: "#", type: "int" }, { key: "name", label: "Product" }, { key: "family", label: "Family" }, { key: "sub", label: "Sub group" },
            { key: "qty", label: "Units", type: "num" }, { key: "revenue", label: "Revenue", type: "money" }, { key: "avg", label: "Avg unit", type: "money" },
            { key: "invoices", label: "Invoices", type: "int" }, { key: "share", label: "Share", type: "pct" },
          ]}
          rows={rows.map((p, i) => ({
            rank: i + 1, name: p.name, family: p.cls.family, sub: p.cls.model ? `${p.cls.brand} ${p.cls.model}` : p.cls.sub,
            qty: p.qty, revenue: p.revenue, avg: p.qty ? p.revenue / p.qty : null, invoices: p.invoices, share: metric === "revenue" ? p.revenue / totalRev : p.qty / totalQty,
          }))} />
      </Panel>
    </AnalyticsShell>
  );
}
