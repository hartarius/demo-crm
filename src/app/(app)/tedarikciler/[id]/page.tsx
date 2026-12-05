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
  return { title: s?.name ?? "Tedarikçi" };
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
      <Link href="/tedarikciler" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Tedarikçiler
      </Link>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <FadeIn className="space-y-4">
          <div className="card p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-500/10 text-sky-600"><Building2 className="h-5 w-5" /></div>
              <div className="min-w-0">
                <h1 className="text-xl font-semibold tracking-tight">{s.name}</h1>
                <p className="text-sm text-zinc-500">Tedarikçi{s.erpClass1 ? ` · ${s.erpClass1}` : ""}</p>
              </div>
            </div>
          </div>
          <ErpInfoCard r={s} />
          <div className="card p-5">
            <h2 className="mb-2 flex items-center gap-2 font-semibold"><StickyNote className="h-4 w-4 text-brand-500" />Notlarımız</h2>
            <NotesForm id={s.id} notes={s.notes} action={saveSupplierNotes} readOnly={!(await isAdminUser())} placeholder="Ör. nereden tanıyoruz, ödeme şartları, kiminle konuşuluyor… (ERP aktarımı bu alanı değiştirmez)" />
            {s.updatedBy && <p className="mt-2 text-[11px] text-zinc-400">Son düzenleyen: {s.updatedBy.name} · {fmtDateTime(s.updatedAt)}</p>}
          </div>
        </FadeIn>

        <FadeIn delay={0.08} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold"><Receipt className="h-4 w-4 text-brand-500" />Alışlar <span className="text-sm font-normal text-zinc-500">({count.toLocaleString("tr-TR")} belge)</span></h2>
            {count > 0 && <Link href={hrefWith("/alislar", {}, { tedarikci: s.id })} className="btn-secondary">Tüm alışlar ve filtreler</Link>}
          </div>
          {count === 0 ? (
            <div className="card p-6 text-sm text-zinc-500">Bu tedarikçiye bağlı alış belgesi yok.</div>
          ) : (
            <>
              <PurchaseTotals totals={totals} />
              <p className="text-xs text-zinc-500">Son {recent.length} belge</p>
              <PurchaseTable rows={recent} showSupplier={false} />
            </>
          )}
        </FadeIn>
      </div>
    </>
  );
}
