import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Info } from "lucide-react";
import { resolveCurrency, resolvePeriod, type Period } from "@/lib/analytics/period";
import { lastSaleImport, saleCurrencies, salesRange, type SalesFilter } from "@/lib/analytics/sales";
import { fmtDateShort, fmtDateTime } from "@/lib/format";
import { fmtPct } from "@/lib/money";
import type { SP } from "@/lib/erp-view";
import { EmptyState, PageHeader } from "@/components/ui";
import { FadeIn } from "@/components/Motion";
import { AnalyticsNav } from "@/components/analytics/AnalyticsNav";
import { FilterBar } from "@/components/analytics/FilterBar";
import { CountUp } from "@/components/analytics/CountUp";

export type Ctx = {
  sp: SP; period: Period; currency: string; currencies: { currency: string; count: number }[];
  f: SalesFilter; prev: SalesFilter; hasData: boolean; range: { min: Date | null; max: Date | null; count: number };
  lastImport: { createdAt: Date; fileName: string } | null;
};

export async function loadCtx(spP: Promise<SP>): Promise<Ctx> {
  const sp = await spP;
  const [currencies, range, lastImport] = await Promise.all([saleCurrencies(), salesRange(), lastSaleImport()]);
  const period = resolvePeriod(sp);
  const currency = resolveCurrency(sp.para, currencies.map((c) => c.currency));
  return {
    sp, period, currency, currencies, range, lastImport, hasData: range.count > 0,
    f: { currency, from: period.from, to: period.to },
    prev: { currency, from: period.prevFrom, to: period.prevTo },
  };
}

/** Tüm analiz sayfalarının ortak başlığı: sekmeler + dönem/para birimi seçici */
export function AnalyticsShell({ ctx, title, subtitle, children }: { ctx: Ctx; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle ?? `${ctx.period.label} · ${ctx.currency} · ciro KDV hariç net tutardır`} />
      <Suspense><AnalyticsNav /></Suspense>
      {ctx.hasData ? (
        <>
          <Suspense>
            <FilterBar period={ctx.period.key} fromDay={ctx.period.fromDay} toDay={ctx.period.toDay} currency={ctx.currency} currencies={ctx.currencies} />
          </Suspense>
          {children}
          <p className="mt-8 flex items-start gap-1.5 text-xs text-zinc-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Kaynak: ERP satış raporu – örnek veri ({fmtDateShort(ctx.range.min)} – {fmtDateShort(ctx.range.max)}, {ctx.range.count.toLocaleString("tr-TR")} fatura)
              {ctx.lastImport ? ` · son aktarım ${fmtDateTime(ctx.lastImport.createdAt)}` : ""}. Para birimleri birbirine eklenmez. Ürün tutarları kalem neti, fatura tutarları belge netidir (belge altı indirim farkı olabilir).
            </span>
          </p>
        </>
      ) : (
        <EmptyState title="Henüz satış verisi yok" text="Bu demo sürümünde ERP aktarımı kapalı; satış verileri her gece yenilenen örnek verilerdir." />
      )}
    </>
  );
}

export function Panel({ title, subtitle, action, children, className = "", delay = 0, testId }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; delay?: number; testId?: string }) {
  return (
    <FadeIn delay={delay} className={`card p-5 ${className}`} data-testid={testId}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </FadeIn>
  );
}

export function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev) return <span className="text-xs text-zinc-400">önceki dönem verisi yok</span>;
  const d = (now - prev) / prev;
  const up = d >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${up ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`} title="Önceki eşit uzunluktaki döneme göre">
      {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}{fmtPct(Math.abs(d))} <span className="font-normal text-zinc-500">önceki döneme göre</span>
    </span>
  );
}

export function Kpi({ label, value, kind = "int", currency, prev, foot, icon, testId, delay = 0 }: {
  label: string; value: number; kind?: "money" | "int" | "num" | "pct"; currency?: string; prev?: number; foot?: React.ReactNode; icon?: React.ReactNode; testId?: string; delay?: number;
}) {
  return (
    <FadeIn delay={delay} className="card relative overflow-hidden p-4" data-testid={testId}>
      <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-zinc-500">{label}{icon}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight"><CountUp value={value} kind={kind} currency={currency} /></div>
      <div className="mt-1 min-h-4">{prev !== undefined ? <Delta now={value} prev={prev} /> : foot}</div>
    </FadeIn>
  );
}

/** Dönem/para birimini koruyarak alt sayfaya bağlantı */
export function tabHref(path: string, ctx: Ctx, extra: Record<string, string | undefined> = {}) {
  const q = new URLSearchParams();
  for (const k of ["donem", "baslangic", "bitis", "para"]) if (ctx.sp[k]) q.set(k, ctx.sp[k]!);
  for (const [k, v] of Object.entries(extra)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">{children} →</Link>;
}

/** Ay listesi + değer haritası → grafik verisi (boş aylar 0) */
export function seriesByMonth<T>(months: string[], label: (m: string) => string, get: (m: string) => T) {
  return months.map((m) => ({ label: label(m), month: m, ...get(m) }));
}

/** Sayfa içi seçenek düğmeleri (URL parametresi olarak) */
export function OptionChips({ ctx, path, param, value, options, extra = {} }: {
  ctx: Ctx; path: string; param: string; value: string; options: { value: string; label: string }[]; extra?: Record<string, string | undefined>;
}) {
  return (
    <div className="inline-flex rounded-xl bg-zinc-100 p-0.5 text-xs dark:bg-zinc-800" data-param={param}>
      {options.map((o) => (
        <Link key={o.value} scroll={false} href={tabHref(path, ctx, { ...extra, [param]: o.value })}
          className={`rounded-lg px-2.5 py-1 font-medium transition ${o.value === value ? "bg-white text-brand-600 shadow-sm dark:bg-zinc-900 dark:text-brand-400" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"}`}>
          {o.label}
        </Link>
      ))}
    </div>
  );
}
