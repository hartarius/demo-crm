import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, isService, productMonthly } from "@/lib/analytics/sales";
import { FAMILY_COLORS } from "@/lib/analytics/product-families";
import type { SP } from "@/lib/erp-view";
import { MultiLine, RankBar } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, loadCtx, OptionChips, Panel } from "../shared";

export const metadata = { title: "En çok satılan ürünler · Analizler" };
const PATH = "/analizler/urunler";

export default async function TopProducts({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "En çok satılan ürünler";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { sp, currency: cur, period } = ctx;
  const metric = sp.olcut === "ciro" ? "ciro" : "adet";
  const top = [10, 20, 50].includes(Number(sp.ilk)) ? Number(sp.ilk) : 10;
  const withServices = sp.hizmet === "1";
  const keep = { olcut: sp.olcut, ilk: sp.ilk, hizmet: sp.hizmet };

  const all = aggregateProducts(await productMonthly(ctx.f));
  const rows = (withServices ? all : all.filter((p) => !isService(p))).sort((a, b) => (metric === "ciro" ? b.revenue - a.revenue : b.qty - a.qty));
  const totalQty = rows.reduce((s, p) => s + p.qty, 0) || 1;
  const totalRev = rows.reduce((s, p) => s + p.revenue, 0) || 1;
  const val = (p: (typeof rows)[number]) => (metric === "ciro" ? p.revenue : p.qty);

  const months = monthsBetween(period.fromDay, period.toDay);
  const five = rows.slice(0, 5);
  const trend = months.map((m) => Object.fromEntries([["label", monthLabel(m)], ...five.map((p, i) => [`p${i}`, metric === "ciro" ? p.months[m]?.revenue ?? 0 : p.months[m]?.qty ?? 0])]));

  const controls = (
    <div className="flex flex-wrap gap-2">
      <OptionChips ctx={ctx} path={PATH} param="olcut" value={metric} extra={keep} options={[{ value: "adet", label: "Adet" }, { value: "ciro", label: "Ciro" }]} />
      <OptionChips ctx={ctx} path={PATH} param="ilk" value={String(top)} extra={keep} options={[{ value: "10", label: "İlk 10" }, { value: "20", label: "İlk 20" }, { value: "50", label: "İlk 50" }]} />
      <OptionChips ctx={ctx} path={PATH} param="hizmet" value={withServices ? "1" : "0"} extra={keep} options={[{ value: "0", label: "Hizmetler hariç" }, { value: "1", label: "Hizmetler dahil" }]} />
    </div>
  );

  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <Panel title={`İlk ${top} ürün · ${metric === "ciro" ? "ciroya" : "adede"} göre`} subtitle={`${rows.length.toLocaleString("tr-TR")} farklı ürün satıldı`} action={controls} className="mb-5" testId="panel-top-products">
        <RankBar data={rows.slice(0, top).map((p) => ({ label: p.name, value: val(p), sub: p.cls.family, color: FAMILY_COLORS[p.cls.family] }))} kind={metric === "ciro" ? "money" : "num"} currency={cur} name={metric === "ciro" ? "Ciro" : "Adet"} labelWidth={260} rowHeight={top > 20 ? 24 : 30} />
      </Panel>
      <Panel title="İlk 5 ürünün aylık eğilimi" subtitle={metric === "ciro" ? "Aylık ciro" : "Aylık adet"} className="mb-5" delay={0.05}>
        <MultiLine data={trend} series={five.map((p, i) => ({ key: `p${i}`, name: p.name }))} kind={metric === "ciro" ? "money" : "num"} currency={cur} />
      </Panel>
      <Panel title="Tüm ürünler" subtitle="Sütun başlığına tıklayarak sıralayın" delay={0.1}>
        <DataTable fileName={`urunler-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} testId="table-products"
          initialSort={{ key: metric === "ciro" ? "revenue" : "qty", dir: "desc" }}
          cols={[
            { key: "rank", label: "#", type: "int" }, { key: "name", label: "Ürün" }, { key: "family", label: "Aile" }, { key: "sub", label: "Alt grup" },
            { key: "qty", label: "Adet", type: "num" }, { key: "revenue", label: "Ciro", type: "money" }, { key: "avg", label: "Ort. birim", type: "money" },
            { key: "invoices", label: "Fatura", type: "int" }, { key: "share", label: "Pay", type: "pct" },
          ]}
          rows={rows.map((p, i) => ({
            rank: i + 1, name: p.name, family: p.cls.family, sub: p.cls.model ? `${p.cls.brand} ${p.cls.model}` : p.cls.sub,
            qty: p.qty, revenue: p.revenue, avg: p.qty ? p.revenue / p.qty : null, invoices: p.invoices, share: metric === "ciro" ? p.revenue / totalRev : p.qty / totalQty,
          }))} />
      </Panel>
    </AnalyticsShell>
  );
}
