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

export const metadata = { title: "Purchases" };

const PATH = "/purchases";
const SORTS = { date: "date", doc: "documentNo", supplier: "supplierName", net: "netAmount", vat: "vatAmount", total: "totalAmount" } as const;
type SortKey = keyof typeof SORTS;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export default async function PurchasesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const supplierId = sp.supplier?.trim() ?? "";
  const from = sp.from && DAY.test(sp.from) ? sp.from : "";
  const to = sp.to && DAY.test(sp.to) ? sp.to : "";
  const cur = sp.currency?.trim() ?? "";
  const type = sp.type === "return" || sp.type === "purchase" ? sp.type : "";
  const unmatched = sp.unmatched === "1";
  const sort: SortKey = (sp.sort && sp.sort in SORTS ? sp.sort : "date") as SortKey;
  const dir = sp.dir === "asc" ? "asc" : sp.dir === "desc" ? "desc" : sort === "supplier" || sort === "doc" ? "asc" : "desc";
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
      type === "return" ? { isReturn: true } : type === "purchase" ? { isReturn: false } : {},
      unmatched ? { supplierId: null } : {},
    ],
  };
  const orderBy: Prisma.PurchaseOrderByWithRelationInput[] = [
    { [SORTS[sort]]: sort === "date" || sort === "supplier" ? dir : { sort: dir, nulls: "last" } },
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
  const filtered = !!(q || supplierId || from || to || cur || type || unmatched);
  const th = (label: string, field: SortKey, cls = "") => <SortTh label={label} field={field} path={PATH} sp={sp} current={sort} dir={dir} className={cls} firstDir={field === "supplier" || field === "doc" ? "asc" : "desc"} />;

  return (
    <>
      <PageHeader title="Purchases" subtitle={`${total.toLocaleString("en-US")} purchase documents · from the ERP purchase report (sample data)`} action={<Link href="/suppliers" className="btn-secondary">Suppliers</Link>} />
      <div className="-mt-4 mb-4"><ErpSyncNote imports={imports} /></div>

      <form className="card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_150px_150px_140px_140px_auto]">
        <input type="hidden" name="sort" value={sp.sort ?? ""} />
        <input type="hidden" name="dir" value={sp.dir ?? ""} />
        {supplierId && <input type="hidden" name="supplier" value={supplierId} />}
        <div className="relative sm:col-span-2 lg:col-span-3 xl:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input name="q" defaultValue={q} placeholder="Document no, supplier, tax no, product, note…" className="input pl-9" />
        </div>
        <MobileFilters active={[from, to, cur, type, unmatched].filter(Boolean).length}>
        <label className="sr-only" htmlFor="from">From</label>
        <input id="from" type="date" name="from" defaultValue={from} className="input" title="Start date" />
        <label className="sr-only" htmlFor="to">To</label>
        <input id="to" type="date" name="to" defaultValue={to} className="input" title="End date" />
        <select name="currency" defaultValue={cur} className="input" aria-label="Currency">
          <option value="">All currencies</option>
          {currencies.map((c) => <option key={c.currency} value={c.currency}>{c.currency} · {c._count._all}</option>)}
        </select>
        <select name="type" defaultValue={type} className="input" aria-label="Type">
          <option value="">Purchases + returns</option>
          <option value="purchase">Purchases only</option>
          <option value="return">Returns only</option>
        </select>
        </MobileFilters>
        <button className="btn-secondary min-h-11 sm:min-h-0">Filter</button>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-600 dark:text-zinc-300 sm:col-span-2 lg:col-span-3 xl:col-span-6">
          {supplier && (
            <span className="chip bg-brand-500/10 text-brand-700 dark:text-brand-300">
              Supplier: {supplier.name}
              <Link href={hrefWith(PATH, sp, { supplier: null, page: null })} aria-label="Remove supplier filter"><X className="h-3 w-3" /></Link>
            </span>
          )}
          <label className="flex items-center gap-2"><input type="checkbox" name="unmatched" value="1" defaultChecked={unmatched} className="h-4 w-4 accent-brand-500" /> Not matched to a supplier ({unmatchedCount.toLocaleString("en-US")})</label>
          {filtered && <Link href={PATH} className="text-xs text-zinc-400 hover:text-brand-600">Clear filters</Link>}
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyState title={filtered ? "No matching purchases" : "No purchase data yet"} text="ERP import is disabled in this demo build; purchases are sample data refreshed every night." />
      ) : (
        <FadeIn className="space-y-4">
          <PurchaseTotals totals={totals} />
          <p className="text-xs text-zinc-500">Totals follow the active filter and are summed per currency. Returns are included in the totals with their own sign, exactly as in the ERP report.</p>
          <SortChips path={PATH} sp={sp} current={sort} dir={dir} fields={[{ label: "Date", field: "date" }, { label: "Total", field: "total" }, { label: "Supplier", field: "supplier", firstDir: "asc" }, { label: "Document no", field: "doc", firstDir: "asc" }]} />
          <PurchaseTable
            rows={rows}
            head={
              <tr>
                {th("Date", "date", "pl-4")}
                {th("Document no", "doc")}
                {th("Supplier", "supplier")}
                {th("Net", "net", "text-right")}
                {th("VAT", "vat", "text-right")}
                {th("Total", "total", "pr-4 text-right")}
              </tr>
            }
          />
          <Pagination path={PATH} sp={sp} page={page} total={total} pageSize={PAGE_SIZE} />
        </FadeIn>
      )}
    </>
  );
}
