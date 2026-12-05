import { cityRows } from "@/lib/analytics/sales";
import type { SP } from "@/lib/erp-view";
import { Donut, RankBar } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, Kpi, loadCtx, OptionChips, Panel } from "../shared";

export const metadata = { title: "Bölge dağılımı · Analizler" };
const PATH = "/analizler/bolgeler";
const NO_CITY = "İl belirtilmemiş";

export default async function Regions({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Bölge dağılımı";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const { sp, currency: cur, period } = ctx;
  const metric = sp.olcut === "fatura" ? "fatura" : sp.olcut === "musteri" ? "musteri" : "ciro";
  const v = (c: { revenue: number; invoices: number; customers: number }) => (metric === "fatura" ? c.invoices : metric === "musteri" ? c.customers : c.revenue);
  const rows = (await cityRows(ctx.f)).map((c) => ({ ...c, label: c.city ?? NO_CITY })).sort((a, b) => v(b) - v(a));
  const named = rows.filter((c) => c.city);
  const total = { revenue: rows.reduce((s, c) => s + c.revenue, 0) || 1, invoices: rows.reduce((s, c) => s + c.invoices, 0) || 1 };
  const top5 = named.slice(0, 5);
  const rest = rows.filter((c) => !top5.includes(c));
  const kind = metric === "ciro" ? "money" : "int";
  const name = metric === "ciro" ? "Ciro" : metric === "fatura" ? "Fatura" : "Müşteri";
  return (
    <AnalyticsShell ctx={ctx} title={title}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Satış yapılan il" value={named.length} />
        <Kpi label="En güçlü il" value={named[0]?.revenue ?? 0} kind="money" currency={cur} delay={0.05} foot={<span className="text-xs text-zinc-500">{named[0]?.city ?? "—"}</span>} />
        <Kpi label="İlk 5 ilin cirodaki payı" value={total.revenue ? top5.reduce((s, c) => s + c.revenue, 0) / total.revenue : 0} kind="pct" delay={0.1} foot={<span className="text-xs text-zinc-500">dönem cirosu içinde</span>} />
        <Kpi label="İli boş fatura" value={rows.find((c) => !c.city)?.invoices ?? 0} delay={0.15} foot={<span className="text-xs text-zinc-500">ERP kaydında il yok</span>} />
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title={`İllere göre ${name.toLowerCase()}`} subtitle="İlk 25 il" testId="panel-cities"
          action={<OptionChips ctx={ctx} path={PATH} param="olcut" value={metric} options={[{ value: "ciro", label: "Ciro" }, { value: "fatura", label: "Fatura" }, { value: "musteri", label: "Müşteri" }]} />}>
          <RankBar data={named.slice(0, 25).map((c) => ({ label: c.label, value: v(c) }))} kind={kind} currency={cur} color="#0ea5e9" name={name} labelWidth={110} rowHeight={26} />
        </Panel>
        <Panel title="Pay dağılımı" subtitle={`İlk 5 il ve diğerleri · ${name.toLowerCase()}`} delay={0.05}>
          <Donut data={[...top5.map((c) => ({ label: c.label, value: v(c) })), { label: "Diğer iller", value: rest.reduce((s, c) => s + v(c), 0), color: "#a1a1aa" }]} kind={kind} currency={cur} />
        </Panel>
      </div>
      <Panel title="Tüm iller" delay={0.1}>
        <DataTable fileName={`bolgeler-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} initialSort={{ key: metric === "fatura" ? "invoices" : metric === "musteri" ? "customers" : "revenue", dir: "desc" }} testId="table-cities"
          cols={[{ key: "city", label: "İl" }, { key: "revenue", label: "Ciro", type: "money" }, { key: "share", label: "Ciro payı", type: "pct" }, { key: "invoices", label: "Fatura", type: "int" }, { key: "customers", label: "Müşteri", type: "int" }, { key: "avg", label: "Ort. fatura", type: "money" }]}
          rows={rows.map((c) => ({ city: c.label, revenue: c.revenue, share: c.revenue / total.revenue, invoices: c.invoices, customers: c.customers, avg: c.revenue / c.invoices }))} />
      </Panel>
    </AnalyticsShell>
  );
}
