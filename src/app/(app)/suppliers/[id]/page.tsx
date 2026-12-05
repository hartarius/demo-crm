import Link from "next/link";
import { isAdminUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Receipt, StickyNote } from "lucide-react";
import { prisma } from "@/lib/db";
import { purchaseTotals } from "@/lib/purchases";
import { fmtDateTime } from "@/lib/format";
import { hrefWith } from "@/lib/erp-view";
import { FadeIn } from "@/components/Motion";
import { ErpInfoCard } from "@/components/ErpInfoCard";
import { NotesForm } from "@/components/NotesForm";
import { PurchaseTable, PurchaseTotals } from "@/components/PurchaseViews";
import { saveSupplierNotes } from "../actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await prisma.supplier.findUnique({ where: { id }, select: { name: true } });
  return { title: s?.name ?? "Supplier" };
}

export default async function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await prisma.supplier.findUnique({ where: { id }, include: { updatedBy: { select: { name: true } } } });
  if (!s) notFound();
  const [totals, recent, count] = await Promise.all([
    purchaseTotals(prisma, { supplierId: id }),
    prisma.purchase.findMany({
      where: { supplierId: id }, orderBy: [{ date: "desc" }, { documentNo: "desc" }], take: 15,
      select: { id: true, date: true, documentNo: true, supplierName: true, supplierId: true, isReturn: true, status: true, currency: true, netAmount: true, vatAmount: true, totalAmount: true, erpMissingSince: true, _count: { select: { items: true } } },
    }),
    prisma.purchase.count({ where: { supplierId: id } }),
  ]);

  return (
    <>
      <Link href="/suppliers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Suppliers
      </Link>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <FadeIn className="space-y-4">
          <div className="card p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-500/10 text-sky-600"><Building2 className="h-5 w-5" /></div>
              <div className="min-w-0">
                <h1 className="text-xl font-semibold tracking-tight">{s.name}</h1>
                <p className="text-sm text-zinc-500">Supplier{s.erpClass1 ? ` · ${s.erpClass1}` : ""}</p>
              </div>
            </div>
          </div>
          <ErpInfoCard r={s} />
          <div className="card p-5">
            <h2 className="mb-2 flex items-center gap-2 font-semibold"><StickyNote className="h-4 w-4 text-brand-500" />Our notes</h2>
            <NotesForm id={s.id} notes={s.notes} action={saveSupplierNotes} readOnly={!(await isAdminUser())} placeholder="E.g. how we know them, payment terms, who we talk to… (ERP import never touches this field)" />
            {s.updatedBy && <p className="mt-2 text-[11px] text-zinc-400">Last edited by: {s.updatedBy.name} · {fmtDateTime(s.updatedAt)}</p>}
          </div>
        </FadeIn>

        <FadeIn delay={0.08} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold"><Receipt className="h-4 w-4 text-brand-500" />Purchases <span className="text-sm font-normal text-zinc-500">({count.toLocaleString("en-US")} documents)</span></h2>
            {count > 0 && <Link href={hrefWith("/purchases", {}, { supplier: s.id })} className="btn-secondary">All purchases & filters</Link>}
          </div>
          {count === 0 ? (
            <div className="card p-6 text-sm text-zinc-500">No purchase documents linked to this supplier.</div>
          ) : (
            <>
              <PurchaseTotals totals={totals} />
              <p className="text-xs text-zinc-500">Last {recent.length} documents</p>
              <PurchaseTable rows={recent} showSupplier={false} />
            </>
          )}
        </FadeIn>
      </div>
    </>
  );
}
