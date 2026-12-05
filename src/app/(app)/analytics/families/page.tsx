import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, groupBy, productMonthly } from "@/lib/analytics/sales";
import { FAMILY, FAMILY_COLORS, UNKNOWN_BRAND } from "@/lib/analytics/product-families";
import type { SP } from "@/lib/erp-view";
import { ColumnBars, Donut, RankBar, StackedBars } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, loadCtx, MoreLink, OptionChips, Panel, tabHref } from "../shared";

export const metadata = { title: "Products / models · Analytics" };
const PATH = "/analytics/families";

export default async function Families({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Product and model drill-down";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { sp, currency: cur, period } = ctx;
  const metric = sp.metric === "revenue" ? "revenue" : "qty";
  const brand = sp.brand?.trim() || "";
  const keep = { metric: sp.metric, brand: sp.brand };
  const kind = metric === "revenue" ? "money" : "num";
  const v = (g: { qty: number; revenue: number }) => (metric === "revenue" ? g.revenue : g.qty);
  const sortV = <T extends { qty: number; revenue: number }>(a: T[]) => [...a].sort((x, y) => v(y) - v(x));

  const products = aggregateProducts(await productMonthly(ctx.f));
  const fams = sortV(groupBy(products, (p) => p.cls.family));
  const months = monthsBetween(period.fromDay, period.toDay);
  const famNames = fams.map((g) => g.key);
  const stacked = months.map((m) => {
    const row: Record<string, string | number> = { label: monthLabel(m) };
    for (const n of famNames) row[n] = 0;
    for (const p of products) { const x = p.months[m]; if (x) row[p.cls.family] = Number(row[p.cls.family]) + (metric === "revenue" ? x.revenue : x.qty); }
    return row;
  });

  const rack = products.filter((p) => p.cls.family === FAMILY.RACK);
  const brands = sortV(groupBy(rack, (p) => p.cls.brand ?? UNKNOWN_BRAND));
  const models = brand ? sortV(groupBy(rack.filter((p) => (p.cls.brand ?? UNKNOWN_BRAND) === brand), (p) => p.cls.model)) : [];
  const allModels = sortV(groupBy(rack, (p) => `${p.cls.brand ?? UNKNOWN_BRAND}|${p.cls.model ?? "—"}`));
  const origin = sortV(groupBy(rack, (p) => p.cls.sub));
  const carrier = sortV(groupBy(products.filter((p) => p.cls.family === FAMILY.CARRIER), (p) => p.cls.sub));
  const parts = sortV(groupBy(products.filter((p) => p.cls.family === FAMILY.PART), (p) => p.cls.sub));

  const action = <OptionChips ctx={ctx} path={PATH} param="metric" value={metric} extra={keep} options={[{ value: "qty", label: "Units" }, { value: "revenue", label: "Revenue" }]} />;

  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Product families by month" subtitle={metric === "revenue" ? "Line net" : "Units sold"} action={action} testId="panel-families">
          <StackedBars data={stacked} series={famNames.map((n) => ({ key: n, name: n, color: FAMILY_COLORS[n] }))} kind={kind} currency={cur} />
        </Panel>
        <Panel title="Family shares" subtitle={metric === "revenue" ? "Revenue" : "Units"} delay={0.05}>
          <Donut data={fams.map((g) => ({ label: g.key, value: v(g), color: FAMILY_COLORS[g.key] }))} kind={kind} currency={cur} height={220} />
        </Panel>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Roof rack system · vehicle brand" subtitle="Click a bar: that brand's models" testId="panel-brands">
          <RankBar data={brands.slice(0, 20).map((g) => ({ label: g.key, value: v(g), href: tabHref(PATH, ctx, { ...keep, brand: g.key }), color: g.key === brand ? "#4338ca" : undefined }))} kind={kind} currency={cur} name={metric === "revenue" ? "Revenue" : "Units"} labelWidth={130} />
        </Panel>
        <Panel title={brand ? `${brand} · models` : "Roof rack system · best-selling models"} subtitle={brand ? "By model" : "No brand selected; top 20 models across all brands"} delay={0.05}
          action={brand ? <MoreLink href={tabHref(PATH, ctx, { metric: sp.metric })}>All brands</MoreLink> : undefined} testId="panel-models">
          <RankBar data={(brand ? models : allModels).slice(0, 20).map((g) => ({ label: brand ? g.key : g.key.replace("|", " "), value: v(g) }))} kind={kind} currency={cur} color="#818cf8" name={metric === "revenue" ? "Revenue" : "Units"} labelWidth={190} />
        </Panel>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Panel title="Roof rack system · domestic / imported" subtitle="From category and product name">
          <Donut data={origin.map((g, i) => ({ label: g.key, value: v(g), color: ["#4f46e5", "#0ea5e9", "#a1a1aa"][i] }))} kind={kind} currency={cur} height={200} />
        </Panel>
        <Panel title="Carrier types" subtitle={metric === "revenue" ? "Revenue" : "Units"} delay={0.05} className="lg:col-span-2">
          <ColumnBars data={carrier.map((g) => ({ label: g.key, value: v(g) }))} kind={kind} currency={cur} name={metric === "revenue" ? "Revenue" : "Units"} />
        </Panel>
      </div>

      <Panel title="Spare part groups" className="mb-5" delay={0.05}>
        <RankBar data={parts.map((g) => ({ label: g.key, value: v(g) }))} kind={kind} currency={cur} color="#8b5cf6" name={metric === "revenue" ? "Revenue" : "Units"} labelWidth={170} />
      </Panel>

      <Panel title="Roof rack system · brand / model table" delay={0.1}>
        <DataTable fileName={`roof-rack-models-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} testId="table-models" initialSort={{ key: metric === "revenue" ? "revenue" : "qty", dir: "desc" }}
          cols={[{ key: "brand", label: "Brand" }, { key: "model", label: "Model" }, { key: "qty", label: "Units", type: "num" }, { key: "revenue", label: "Revenue", type: "money" }, { key: "invoices", label: "Invoices", type: "int" }, { key: "products", label: "Product codes", type: "int" }]}
          rows={allModels.map((g) => { const [b, m] = g.key.split("|"); return { brand: b, model: m, qty: g.qty, revenue: g.revenue, invoices: g.invoices, products: g.products }; })} />
      </Panel>
      <p className="mt-3 text-xs text-zinc-500">Classification is derived automatically from product names and categories; the rules can be updated in <code>src/lib/analytics/product-families.ts</code>.</p>
    </AnalyticsShell>
  );
}
