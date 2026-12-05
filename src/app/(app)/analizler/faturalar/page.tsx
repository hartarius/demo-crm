import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, bucketLabel, customerRows, invoiceBuckets, isService, kpis, largestInvoices, monthly, productMonthly } from "@/lib/analytics/sales";
import { FAMILY_COLORS } from "@/lib/analytics/product-families";
import type { SP } from "@/lib/erp-view";
import { ColumnBars, ComboTrend, RankBar } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, Kpi, loadCtx, Panel, tabHref } from "../shared";

export const metadata = { title: "Fatura analizi · Analizler" };

export default async function Invoices({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Fatura analizi";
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
        <Kpi label="Fatura" value={k.invoices} prev={kp.invoices} />
        <Kpi label="Ortalama fatura (net)" value={k.avgInvoice} kind="money" currency={cur} prev={kp.avgInvoice} delay={0.05} />
        <Kpi label="Aylık ortalama fatura" value={perMonth} kind="num" delay={0.1} foot={<span className="text-xs text-zinc-500">{ms.length} ay</span>} />
        <Kpi label="KDV dahil toplam" value={k.gross} kind="money" currency={cur} delay={0.15} foot={<span className="text-xs text-zinc-500">KDV {new Intl.NumberFormat("tr-TR", { style: "currency", currency: cur === "TL" ? "TRY" : cur, maximumFractionDigits: 0 }).format(k.vat)}</span>} />
      </div>
      <Panel title="Aylık fatura sayısı ve ciro" className="mb-5" testId="panel-invoice-trend">
        <ComboTrend data={trend} currency={cur} />
      </Panel>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Fatura tutarı dağılımı" subtitle={`Net tutar aralıklarına göre fatura adedi (${cur})`}>
          <ColumnBars data={buckets.map((b) => ({ label: bucketLabel(b.bucket), value: b.invoices }))} kind="int" name="Fatura" />
        </Panel>
        <Panel title="Aylık ortalama fatura tutarı" delay={0.05}>
          <ColumnBars data={trend.map((t) => ({ label: t.label, value: t.avg }))} kind="money" currency={cur} name="Ortalama" color="#f59e0b" />
        </Panel>
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="En çok faturaya giren ürünler" subtitle="Ürünün geçtiği fatura sayısı · hizmetler hariç">
          <RankBar data={products.slice(0, 12).map((p) => ({ label: p.name, value: p.invoices, color: FAMILY_COLORS[p.cls.family] }))} kind="int" name="Fatura" labelWidth={230} />
        </Panel>
        <Panel title="En çok fatura kesilen müşteriler" subtitle="Çubuğa tıklayın: ayrıntı" delay={0.05}>
          <RankBar data={topCust.slice(0, 12).map((c) => ({ label: c.name, value: c.invoices, href: tabHref("/analizler/musteriler", ctx, { musteri: c.key }) }))} kind="int" name="Fatura" color="#8b5cf6" labelWidth={230} />
        </Panel>
      </div>
      <Panel title="En büyük faturalar" testId="table-largest">
        <DataTable fileName={`en-buyuk-faturalar-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} limit={15}
          cols={[{ key: "date", label: "Tarih", type: "date" }, { key: "doc", label: "Belge" }, { key: "customer", label: "Müşteri", href: "href" }, { key: "city", label: "İl" }, { key: "lines", label: "Kalem", type: "int" }, { key: "net", label: "Net", type: "money" }, { key: "total", label: "KDV dahil", type: "money" }]}
          rows={big.map((s) => ({ date: s.date.toISOString(), doc: s.documentNo ?? "—", customer: s.customerName, href: s.customerId ? `/musteriler/${s.customerId}` : null, city: s.city, lines: s._count.items, net: s.netAmount ? Number(s.netAmount) : null, total: s.totalAmount ? Number(s.totalAmount) : null }))} />
      </Panel>
    </AnalyticsShell>
  );
}
