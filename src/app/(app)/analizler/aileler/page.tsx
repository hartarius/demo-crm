import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, groupBy, productMonthly } from "@/lib/analytics/sales";
import { FAMILY, FAMILY_COLORS, UNKNOWN_BRAND } from "@/lib/analytics/product-families";
import type { SP } from "@/lib/erp-view";
import { ColumnBars, Donut, RankBar, StackedBars } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, loadCtx, MoreLink, OptionChips, Panel, tabHref } from "../shared";

export const metadata = { title: "Ürün / model kırılımı · Analizler" };
const PATH = "/analizler/aileler";

export default async function Families({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Ürün ve model kırılımı";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { sp, currency: cur, period } = ctx;
  const metric = sp.olcut === "ciro" ? "ciro" : "adet";
  const brand = sp.marka?.trim() || "";
  const keep = { olcut: sp.olcut, marka: sp.marka };
  const kind = metric === "ciro" ? "money" : "num";
  const v = (g: { qty: number; revenue: number }) => (metric === "ciro" ? g.revenue : g.qty);
  const sortV = <T extends { qty: number; revenue: number }>(a: T[]) => [...a].sort((x, y) => v(y) - v(x));

  const products = aggregateProducts(await productMonthly(ctx.f));
  const fams = sortV(groupBy(products, (p) => p.cls.family));
  const months = monthsBetween(period.fromDay, period.toDay);
  const famNames = fams.map((g) => g.key);
  const stacked = months.map((m) => {
    const row: Record<string, string | number> = { label: monthLabel(m) };
    for (const n of famNames) row[n] = 0;
    for (const p of products) { const x = p.months[m]; if (x) row[p.cls.family] = Number(row[p.cls.family]) + (metric === "ciro" ? x.revenue : x.qty); }
    return row;
  });

  const rack = products.filter((p) => p.cls.family === FAMILY.RACK);
  const brands = sortV(groupBy(rack, (p) => p.cls.brand ?? UNKNOWN_BRAND));
  const models = brand ? sortV(groupBy(rack.filter((p) => (p.cls.brand ?? UNKNOWN_BRAND) === brand), (p) => p.cls.model)) : [];
  const allModels = sortV(groupBy(rack, (p) => `${p.cls.brand ?? UNKNOWN_BRAND}|${p.cls.model ?? "—"}`));
  const origin = sortV(groupBy(rack, (p) => p.cls.sub));
  const carrier = sortV(groupBy(products.filter((p) => p.cls.family === FAMILY.CARRIER), (p) => p.cls.sub));
  const parca = sortV(groupBy(products.filter((p) => p.cls.family === FAMILY.PART), (p) => p.cls.sub));

  const action = <OptionChips ctx={ctx} path={PATH} param="olcut" value={metric} extra={keep} options={[{ value: "adet", label: "Adet" }, { value: "ciro", label: "Ciro" }]} />;

  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Aylara göre ürün aileleri" subtitle={metric === "ciro" ? "Kalem neti" : "Satılan adet"} action={action} testId="panel-families">
          <StackedBars data={stacked} series={famNames.map((n) => ({ key: n, name: n, color: FAMILY_COLORS[n] }))} kind={kind} currency={cur} />
        </Panel>
        <Panel title="Aile payları" subtitle={metric === "ciro" ? "Ciro" : "Adet"} delay={0.05}>
          <Donut data={fams.map((g) => ({ label: g.key, value: v(g), color: FAMILY_COLORS[g.key] }))} kind={kind} currency={cur} height={220} />
        </Panel>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Tavan sistemi · araç markası" subtitle="Çubuğa tıklayın: o markanın modelleri" testId="panel-brands">
          <RankBar data={brands.slice(0, 20).map((g) => ({ label: g.key, value: v(g), href: tabHref(PATH, ctx, { ...keep, marka: g.key }), color: g.key === brand ? "#4338ca" : undefined }))} kind={kind} currency={cur} name={metric === "ciro" ? "Ciro" : "Adet"} labelWidth={130} />
        </Panel>
        <Panel title={brand ? `${brand} · modeller` : "Tavan sistemi · en çok satan modeller"} subtitle={brand ? "Model bazında" : "Marka seçilmedi; tüm markalardan ilk 20 model"} delay={0.05}
          action={brand ? <MoreLink href={tabHref(PATH, ctx, { olcut: sp.olcut })}>Tüm markalar</MoreLink> : undefined} testId="panel-models">
          <RankBar data={(brand ? models : allModels).slice(0, 20).map((g) => ({ label: brand ? g.key : g.key.replace("|", " "), value: v(g) }))} kind={kind} currency={cur} color="#818cf8" name={metric === "ciro" ? "Ciro" : "Adet"} labelWidth={190} />
        </Panel>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Panel title="Tavan sistemi · yerli / ithal" subtitle="Kategori ve ürün adından">
          <Donut data={origin.map((g, i) => ({ label: g.key, value: v(g), color: ["#4f46e5", "#0ea5e9", "#a1a1aa"][i] }))} kind={kind} currency={cur} height={200} />
        </Panel>
        <Panel title="Taşıyıcı tipleri" subtitle={metric === "ciro" ? "Ciro" : "Adet"} delay={0.05} className="lg:col-span-2">
          <ColumnBars data={carrier.map((g) => ({ label: g.key, value: v(g) }))} kind={kind} currency={cur} name={metric === "ciro" ? "Ciro" : "Adet"} />
        </Panel>
      </div>

      <Panel title="Yedek parça grupları" className="mb-5" delay={0.05}>
        <RankBar data={parca.map((g) => ({ label: g.key, value: v(g) }))} kind={kind} currency={cur} color="#8b5cf6" name={metric === "ciro" ? "Ciro" : "Adet"} labelWidth={170} />
      </Panel>

      <Panel title="Tavan sistemi · marka / model tablosu" delay={0.1}>
        <DataTable fileName={`tavan-sistemi-model-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} testId="table-models" initialSort={{ key: metric === "ciro" ? "revenue" : "qty", dir: "desc" }}
          cols={[{ key: "brand", label: "Marka" }, { key: "model", label: "Model" }, { key: "qty", label: "Adet", type: "num" }, { key: "revenue", label: "Ciro", type: "money" }, { key: "invoices", label: "Fatura", type: "int" }, { key: "products", label: "Ürün kodu", type: "int" }]}
          rows={allModels.map((g) => { const [b, m] = g.key.split("|"); return { brand: b, model: m, qty: g.qty, revenue: g.revenue, invoices: g.invoices, products: g.products }; })} />
      </Panel>
      <p className="mt-3 text-xs text-zinc-500">Sınıflandırma ürün adı ve kategoriden otomatik yapılır; kurallar <code>src/lib/analytics/product-families.ts</code> dosyasında güncellenebilir.</p>
    </AnalyticsShell>
  );
}
