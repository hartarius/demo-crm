import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { monthLabel, monthsBetween } from "@/lib/analytics/period";
import { aggregateProducts, avgInterval, customerInvoices, customerRows, customerRowsAllTime, customerSegments, lostInfo, monthly, productMonthly, type CustomerRow } from "@/lib/analytics/sales";
import { FAMILY_COLORS } from "@/lib/analytics/product-families";
import { fmtDate } from "@/lib/format";
import { fmtInt, fmtMoney } from "@/lib/money";
import type { SP } from "@/lib/erp-view";
import { EmptyState } from "@/components/ui";
import { ComboTrend, Donut, RankBar } from "@/components/analytics/Charts";
import { DataTable } from "@/components/analytics/DataTable";
import { AnalyticsShell, Kpi, loadCtx, OptionChips, Panel, tabHref, type Ctx } from "../shared";

export const metadata = { title: "Müşteri analizi · Analizler" };
const PATH = "/analizler/musteriler";

export default async function Customers({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await loadCtx(searchParams);
  const title = "Müşteri analizi";
  if (!ctx.hasData) return <AnalyticsShell ctx={ctx} title={title}>{null}</AnalyticsShell>;
  const key = ctx.sp.musteri?.trim();
  return <AnalyticsShell ctx={ctx} title={title}>{key ? <CustomerDetail ctx={ctx} k={key} /> : <CustomerList ctx={ctx} />}</AnalyticsShell>;
}

async function CustomerList({ ctx }: { ctx: Ctx }) {
  const { sp, currency: cur, period } = ctx;
  const metric = sp.olcut === "fatura" ? "fatura" : "ciro";
  const [rows, segs] = await Promise.all([customerRows(ctx.f), customerSegments(ctx.f)]);
  const sorted = [...rows].sort((a, b) => (metric === "fatura" ? b.invoices - a.invoices || b.revenue - a.revenue : b.revenue - a.revenue));
  const total = rows.reduce((s, c) => s + c.revenue, 0) || 1;
  const top10share = sorted.slice(0, 10).reduce((s, c) => s + c.revenue, 0) / total;
  const href = (c: CustomerRow) => tabHref(PATH, ctx, { musteri: c.key });
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Alım yapan müşteri" value={rows.length} />
        <Kpi label="Müşteri başına ciro" value={total / Math.max(1, rows.length)} kind="money" currency={cur} delay={0.05} />
        <Kpi label="Müşteri başına fatura" value={rows.reduce((s, c) => s + c.invoices, 0) / Math.max(1, rows.length)} kind="num" delay={0.1} />
        <Kpi label="İlk 10 müşterinin payı" value={top10share} kind="pct" delay={0.15} foot={<span className="text-xs text-zinc-500">dönem cirosu içinde</span>} />
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title={`En iyi 15 müşteri · ${metric === "fatura" ? "fatura sayısı" : "ciro"}`} subtitle="Çubuğa tıklayın: en çok ne aldı?" testId="panel-top-customers"
          action={<OptionChips ctx={ctx} path={PATH} param="olcut" value={metric} options={[{ value: "ciro", label: "Ciro" }, { value: "fatura", label: "Fatura sayısı" }]} />}>
          <RankBar data={sorted.slice(0, 15).map((c) => ({ label: c.name, value: metric === "fatura" ? c.invoices : c.revenue, sub: [c.city, c.segment].filter(Boolean).join(" · "), href: href(c) }))}
            kind={metric === "fatura" ? "int" : "money"} currency={cur} color="#8b5cf6" name={metric === "fatura" ? "Fatura" : "Ciro"} labelWidth={220} />
        </Panel>
        <Panel title="Segment dağılımı" subtitle="ERP sınıf 1 · ciro" delay={0.05}>
          <Donut data={segs.map((s) => ({ label: `${s.segment} (${fmtInt(s.customers)})`, value: s.revenue }))} kind="money" currency={cur} />
        </Panel>
      </div>
      <Panel title="Tüm müşteriler" subtitle="Müşteri adına tıklayın: ayrıntı" delay={0.1}>
        <DataTable fileName={`musteriler-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} testId="table-customers" initialSort={{ key: metric === "fatura" ? "invoices" : "revenue", dir: "desc" }}
          cols={[{ key: "name", label: "Müşteri", href: "href" }, { key: "city", label: "İl" }, { key: "segment", label: "Segment" }, { key: "invoices", label: "Fatura", type: "int" }, { key: "revenue", label: "Ciro", type: "money" }, { key: "avg", label: "Ort. fatura", type: "money" }, { key: "share", label: "Pay", type: "pct" }, { key: "last", label: "Son alım", type: "date" }, { key: "matched", label: "CRM" }]}
          rows={sorted.map((c) => ({ name: c.name, href: href(c), city: c.city, segment: c.segment, invoices: c.invoices, revenue: c.revenue, avg: c.revenue / c.invoices, share: c.revenue / total, last: c.last.toISOString(), matched: c.customerId ? "Eşleşti" : "Eşleşmedi" }))} />
      </Panel>
    </>
  );
}

async function CustomerDetail({ ctx, k }: { ctx: Ctx; k: string }) {
  const { currency: cur, period } = ctx;
  const [[c], [all], months, prods, invoices] = await Promise.all([
    customerRows(ctx.f, k), customerRowsAllTime(cur, ctx.period.to, k), monthly(ctx.f, k), productMonthly(ctx.f, k), customerInvoices(ctx.f, k),
  ]);
  const back = <Link href={tabHref(PATH, ctx)} className="btn-ghost mb-4 text-sm"><ArrowLeft className="h-4 w-4" /> Tüm müşteriler</Link>;
  if (!c) return <>{back}<EmptyState title="Bu dönemde bu müşteriye satış yok" text={all ? `Son alım: ${fmtDate(all.last)}. Dönemi genişletmeyi deneyin.` : "Seçili para biriminde satış bulunamadı."} /></>;
  const products = aggregateProducts(prods).sort((a, b) => b.revenue - a.revenue);
  const byQty = [...products].sort((a, b) => b.qty - a.qty);
  const byMonth = new Map(months.map((m) => [m.month, m]));
  const trend = monthsBetween(period.fromDay, period.toDay).map((m) => ({ label: monthLabel(m), revenue: byMonth.get(m)?.revenue ?? 0, invoices: byMonth.get(m)?.invoices ?? 0 }));
  const life = all ? lostInfo(all, ctx.period.to) : null;
  const interval = avgInterval(c);
  return (
    <div data-testid="customer-detail">
      {back}
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold">{c.name}</h2>
          <p className="text-sm text-zinc-500">{[c.city, c.segment, `ilk alım ${fmtDate(all?.first ?? c.first)}`].filter(Boolean).join(" · ")}</p>
        </div>
        {life?.lost && <span className="chip bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300">Kaybedilmiş olabilir · {life.daysSince} gündür alım yok</span>}
        {c.customerId ? <Link href={`/musteriler/${c.customerId}`} className="btn-secondary text-sm">Müşteri kartı <ExternalLink className="h-3.5 w-3.5" /></Link> : <span className="chip">CRM kaydıyla eşleşmedi</span>}
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Ciro" value={c.revenue} kind="money" currency={cur} />
        <Kpi label="Fatura" value={c.invoices} delay={0.05} foot={<span className="text-xs text-zinc-500">{c.activeMonths} farklı ay</span>} />
        <Kpi label="Ortalama fatura" value={c.revenue / c.invoices} kind="money" currency={cur} delay={0.1} />
        <Kpi label="Ort. alım aralığı" value={interval ?? 0} kind="num" delay={0.15} foot={<span className="text-xs text-zinc-500">{interval === null ? "tek alım günü" : `gün · son alım ${fmtDate(c.last)}`}</span>} />
      </div>
      <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="En çok aldığı ürünler · ciro" testId="panel-customer-products">
          <RankBar data={products.slice(0, 10).map((p) => ({ label: p.name, value: p.revenue, color: FAMILY_COLORS[p.cls.family], sub: `${fmtInt(p.qty)} adet` }))} kind="money" currency={cur} name="Ciro" labelWidth={220} />
        </Panel>
        <Panel title="En çok aldığı ürünler · adet" delay={0.05}>
          <RankBar data={byQty.slice(0, 10).map((p) => ({ label: p.name, value: p.qty, color: FAMILY_COLORS[p.cls.family] }))} kind="num" name="Adet" labelWidth={220} />
        </Panel>
      </div>
      <Panel title="Aylık alımlar" className="mb-5">
        <ComboTrend data={trend} currency={cur} height={240} />
      </Panel>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel title="Ürün listesi">
          <DataTable fileName={`musteri-urunleri-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} limit={15} initialSort={{ key: "revenue", dir: "desc" }}
            cols={[{ key: "name", label: "Ürün" }, { key: "family", label: "Aile" }, { key: "qty", label: "Adet", type: "num" }, { key: "revenue", label: "Ciro", type: "money" }, { key: "invoices", label: "Fatura", type: "int" }]}
            rows={products.map((p) => ({ name: p.name, family: p.cls.family, qty: p.qty, revenue: p.revenue, invoices: p.invoices }))} />
        </Panel>
        <Panel title="Son faturalar" delay={0.05}>
          <DataTable fileName={`musteri-faturalari-${period.fromDay}-${period.toDay}-${cur}`} currency={cur} limit={15}
            cols={[{ key: "date", label: "Tarih", type: "date" }, { key: "doc", label: "Belge" }, { key: "lines", label: "Kalem", type: "int" }, { key: "net", label: "Net", type: "money" }, { key: "total", label: "KDV dahil", type: "money" }]}
            rows={invoices.map((s) => ({ date: s.date.toISOString(), doc: s.documentNo ?? "—", lines: s._count.items, net: s.netAmount ? Number(s.netAmount) : null, total: s.totalAmount ? Number(s.totalAmount) : null }))} />
          <p className="mt-2 text-xs text-zinc-500">Toplam: {fmtMoney(c.revenue, cur)} ({fmtInt(c.invoices)} fatura)</p>
        </Panel>
      </div>
    </div>
  );
}
