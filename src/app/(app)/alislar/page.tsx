import { MobileFilters } from "@/components/MobileFilters";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search, X } from "lucide-react";
import { prisma } from "@/lib/db";
import { purchaseTotals } from "@/lib/purchases";
import { normalizeTaxNo } from "@/lib/normalize";
import { PAGE_SIZE, hrefWith, lastImports, pageOf, type SP } from "@/lib/erp-view";
import { EmptyState, PageHeader } from "@/components/ui";
import { ErpSyncNote, Pagination, SortChips, SortTh } from "@/components/ListControls";
import { FadeIn } from "@/components/Motion";
import { PurchaseTable, PurchaseTotals } from "@/components/PurchaseViews";

export const metadata = { title: "Alışlar" };

const PATH = "/alislar";
const SORTS = { tarih: "date", belge: "documentNo", tedarikci: "supplierName", net: "netAmount", kdv: "vatAmount", toplam: "totalAmount" } as const;
type SortKey = keyof typeof SORTS;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export default async function PurchasesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const supplierId = sp.tedarikci?.trim() ?? "";
  const from = sp.baslangic && DAY.test(sp.baslangic) ? sp.baslangic : "";
  const to = sp.bitis && DAY.test(sp.bitis) ? sp.bitis : "";
  const cur = sp.para?.trim() ?? "";
  const tur = sp.tur === "iade" || sp.tur === "normal" ? sp.tur : "";
  const unmatched = sp.eslesmeyen === "1";
  const sort: SortKey = (sp.sirala && sp.sirala in SORTS ? sp.sirala : "tarih") as SortKey;
  const dir = sp.yon === "asc" ? "asc" : sp.yon === "desc" ? "desc" : sort === "tedarikci" || sort === "belge" ? "asc" : "desc";
  const page = pageOf(sp);
  const tax = q ? normalizeTaxNo(q) : null;

  const where: Prisma.PurchaseWhereInput = {
    AND: [
      q
        ? {
            OR: [
              { documentNo: { contains: q, mode: "insensitive" } },
              { supplierName: { contains: q, mode: "insensitive" } },
              { erpNotes: { contains: q, mode: "insensitive" } },
              { notes: { contains: q, mode: "insensitive" } },
              ...(tax ? [{ supplierTaxNo: tax }] : []),
              { items: { some: { OR: [{ productName: { contains: q, mode: "insensitive" } }, { productCode: { contains: q, mode: "insensitive" } }] } } },
            ],
          }
        : {},
      supplierId ? { supplierId } : {},
      from ? { date: { gte: new Date(`${from}T00:00:00+03:00`) } } : {},
      to ? { date: { lte: new Date(`${to}T23:59:59.999+03:00`) } } : {},
      cur ? { currency: cur } : {},
      tur === "iade" ? { isReturn: true } : tur === "normal" ? { isReturn: false } : {},
      unmatched ? { supplierId: null } : {},
    ],
  };
  const orderBy: Prisma.PurchaseOrderByWithRelationInput[] = [
    { [SORTS[sort]]: sort === "tarih" || sort === "tedarikci" ? dir : { sort: dir, nulls: "last" } },
    { date: "desc" },
    { documentNo: "desc" },
  ];

  const [rows, total, totals, currencies, supplier, imports, unmatchedCount] = await Promise.all([
    prisma.purchase.findMany({
      where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: { id: true, date: true, documentNo: true, supplierName: true, supplierId: true, isReturn: true, status: true, currency: true, netAmount: true, vatAmount: true, totalAmount: true, erpMissingSince: true, _count: { select: { items: true } } },
    }),
    prisma.purchase.count({ where }),
    purchaseTotals(prisma, where),
    prisma.purchase.groupBy({ by: ["currency"], _count: { _all: true }, orderBy: { currency: "asc" } }),
    supplierId ? prisma.supplier.findUnique({ where: { id: supplierId }, select: { id: true, name: true } }) : null,
    lastImports(["ALIS"]),
    prisma.purchase.count({ where: { supplierId: null } }),
  ]);
  const filtered = !!(q || supplierId || from || to || cur || tur || unmatched);
  const th = (label: string, field: SortKey, cls = "") => <SortTh label={label} field={field} path={PATH} sp={sp} current={sort} dir={dir} className={cls} firstDir={field === "tedarikci" || field === "belge" ? "asc" : "desc"} />;

  return (
    <>
      <PageHeader title="Alışlar" subtitle={`${total.toLocaleString("tr-TR")} alış belgesi · ERP alış raporundan (örnek veri)`} action={<Link href="/tedarikciler" className="btn-secondary">Tedarikçiler</Link>} />
      <div className="-mt-4 mb-4"><ErpSyncNote imports={imports} /></div>

      <form className="card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_150px_150px_140px_140px_auto]">
        <input type="hidden" name="sirala" value={sp.sirala ?? ""} />
        <input type="hidden" name="yon" value={sp.yon ?? ""} />
        {supplierId && <input type="hidden" name="tedarikci" value={supplierId} />}
        <div className="relative sm:col-span-2 lg:col-span-3 xl:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input name="q" defaultValue={q} placeholder="Belge no, tedarikçi, vergi no, ürün, not…" className="input pl-9" />
        </div>
        <MobileFilters active={[from, to, cur, tur, unmatched].filter(Boolean).length}>
        <label className="sr-only" htmlFor="baslangic">Başlangıç</label>
        <input id="baslangic" type="date" name="baslangic" defaultValue={from} className="input" title="Başlangıç tarihi" />
        <label className="sr-only" htmlFor="bitis">Bitiş</label>
        <input id="bitis" type="date" name="bitis" defaultValue={to} className="input" title="Bitiş tarihi" />
        <select name="para" defaultValue={cur} className="input" aria-label="Para birimi">
          <option value="">Tüm para b.</option>
          {currencies.map((c) => <option key={c.currency} value={c.currency}>{c.currency} · {c._count._all}</option>)}
        </select>
        <select name="tur" defaultValue={tur} className="input" aria-label="Tür">
          <option value="">Alış + iade</option>
          <option value="normal">Yalnızca alış</option>
          <option value="iade">Yalnızca iade</option>
        </select>
        </MobileFilters>
        <button className="btn-secondary min-h-11 sm:min-h-0">Filtrele</button>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-600 dark:text-zinc-300 sm:col-span-2 lg:col-span-3 xl:col-span-6">
          {supplier && (
            <span className="chip bg-brand-500/10 text-brand-700 dark:text-brand-300">
              Tedarikçi: {supplier.name}
              <Link href={hrefWith(PATH, sp, { tedarikci: null, sayfa: null })} aria-label="Tedarikçi filtresini kaldır"><X className="h-3 w-3" /></Link>
            </span>
          )}
          <label className="flex items-center gap-2"><input type="checkbox" name="eslesmeyen" value="1" defaultChecked={unmatched} className="h-4 w-4 accent-brand-500" /> Tedarikçi listesinde eşleşmeyenler ({unmatchedCount.toLocaleString("tr-TR")})</label>
          {filtered && <Link href={PATH} className="text-xs text-zinc-400 hover:text-brand-600">Filtreleri temizle</Link>}
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyState title={filtered ? "Eşleşen alış yok" : "Henüz alış verisi yok"} text="Bu demo sürümünde ERP aktarımı kapalı; alışlar örnek verilerdir ve her gece yenilenir." />
      ) : (
        <FadeIn className="space-y-4">
          <PurchaseTotals totals={totals} />
          <p className="text-xs text-zinc-500">Toplamlar seçili filtreye göredir ve her para birimi ayrı toplanır. İadeler ERP raporundaki gibi kendi işaretleriyle toplamlara dahildir.</p>
          <SortChips path={PATH} sp={sp} current={sort} dir={dir} fields={[{ label: "Tarih", field: "tarih" }, { label: "Toplam", field: "toplam" }, { label: "Tedarikçi", field: "tedarikci", firstDir: "asc" }, { label: "Belge no", field: "belge", firstDir: "asc" }]} />
          <PurchaseTable
            rows={rows}
            head={
              <tr>
                {th("Tarih", "tarih", "pl-4")}
                {th("Belge no", "belge")}
                {th("Tedarikçi", "tedarikci")}
                {th("Net", "net", "text-right")}
                {th("KDV", "kdv", "text-right")}
                {th("Toplam", "toplam", "pr-4 text-right")}
              </tr>
            }
          />
          <Pagination path={PATH} sp={sp} page={page} total={total} pageSize={PAGE_SIZE} />
        </FadeIn>
      )}
    </>
  );
}
