import Link from "next/link";
import { isAdminUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { ArrowLeft, Receipt, StickyNote } from "lucide-react";
import { prisma } from "@/lib/db";
import { fmtDateShort, fmtDateTime, fmtNumber } from "@/lib/format";
import { fmtMoney } from "@/lib/erp-view";
import { FadeIn } from "@/components/Motion";
import { InfoList, MissingChip } from "@/components/ListControls";
import { NotesForm } from "@/components/NotesForm";
import { ReturnChip } from "@/components/PurchaseViews";
import { savePurchaseNotes } from "../../suppliers/actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.purchase.findUnique({ where: { id }, select: { documentNo: true } });
  return { title: p?.documentNo ? `Purchase ${p.documentNo}` : "Purchase document" };
}

export default async function PurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await prisma.purchase.findUnique({ where: { id }, include: { items: { orderBy: { line: "asc" } }, supplier: { select: { id: true, name: true } } } });
  if (!p) notFound();
  const m = (v: { toString(): string } | null) => fmtMoney(v, p.currency);
  const lineTotal = p.items.reduce((s, i) => s + Number(i.total ?? 0), 0);
  const diff = p.items.length ? Math.abs(lineTotal - Number(p.totalAmount ?? 0)) : 0;

  return (
    <>
      <Link href={p.supplier ? `/purchases?supplier=${p.supplier.id}` : "/purchases"} className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Purchases
      </Link>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <FadeIn className="space-y-4">
          <div className="card p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-500/10 text-brand-600"><Receipt className="h-5 w-5" /></div>
              <div className="min-w-0">
                <h1 className="break-all text-lg font-semibold tracking-tight">{p.documentNo ?? "(no document no)"} {p.isReturn && <ReturnChip />} {p.erpMissingSince && <MissingChip />}</h1>
                <p className="text-sm text-zinc-500">{fmtDateShort(p.date)} · {p.currency}</p>
              </div>
            </div>
            <div className="mt-3">
              <InfoList
                items={[
                  ["Supplier", p.supplier ? <Link href={`/suppliers/${p.supplier.id}`} className="text-brand-600 hover:underline dark:text-brand-400">{p.supplier.name}</Link> : <span>{p.supplierName} <span className="text-xs font-normal text-zinc-400">(not matched)</span></span>],
                  ["Match", p.supplierMatch],
                  ["Tax no", p.supplierTaxNo],
                  ["Status", p.status],
                  ["Due", p.dueDate ? fmtDateShort(p.dueDate) : null],
                  ["Warehouse", p.warehouse],
                  ["Expense type", p.expenseType],
                  ["Created by", p.createdByErp],
                  ["Exchange rate", p.exchangeRate && Number(p.exchangeRate) !== 1 ? p.exchangeRate.toString() : null],
                  ["Amount", m(p.grossAmount)],
                  ["Discount", m(p.discount)],
                  ["Net", m(p.netAmount)],
                  ["VAT", m(p.vatAmount)],
                  ["Total", <span key="t" className="text-base">{m(p.totalAmount)}</span>],
                  ["ERP note", p.erpNotes ? <span className="whitespace-pre-wrap font-normal">{p.erpNotes}</span> : null],
                ]}
              />
            </div>
            <p className="mt-3 border-t border-zinc-100 pt-2 text-[11px] text-zinc-400 dark:border-zinc-800">Last ERP import: {fmtDateTime(p.erpSyncedAt)}</p>
          </div>
          <div className="card p-5">
            <h2 className="mb-2 flex items-center gap-2 font-semibold"><StickyNote className="h-4 w-4 text-brand-500" />Our notes</h2>
            <NotesForm id={p.id} notes={p.notes} action={savePurchaseNotes} readOnly={!(await isAdminUser())} />
          </div>
        </FadeIn>

        <FadeIn delay={0.08} className="space-y-3">
          <h2 className="font-semibold">Lines <span className="text-sm font-normal text-zinc-500">({p.items.length})</span></h2>
          {p.items.length === 0 ? (
            <div className="card p-6 text-sm text-zinc-500">No line items (the purchase lines report may not have been imported yet).</div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
                  <tr>
                    <th className="px-3 py-2.5 pl-4 font-medium">Product</th>
                    <th className="px-3 py-2.5 text-right font-medium">Qty</th>
                    <th className="px-3 py-2.5 text-right font-medium">Unit price</th>
                    <th className="px-3 py-2.5 text-right font-medium">Discount</th>
                    <th className="px-3 py-2.5 text-right font-medium">VAT</th>
                    <th className="px-3 py-2.5 pr-4 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {p.items.map((i) => (
                    <tr key={i.id}>
                      <td className="max-w-[340px] px-3 py-2.5 pl-4">
                        <div className="font-medium">{i.productName ?? "—"}</div>
                        <div className="text-xs text-zinc-500">{[i.productCode, i.brand, i.category, i.description].filter(Boolean).join(" · ")}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 text-right tabular-nums">{i.quantity ? fmtNumber(Number(i.quantity)) : "—"} {i.unit ?? ""}</td>
                      <td className="whitespace-nowrap px-3 text-right tabular-nums">{m(i.unitPrice)}</td>
                      <td className="whitespace-nowrap px-3 text-right tabular-nums text-zinc-500">{Number(i.discount ?? 0) ? m(i.discount) : ""}</td>
                      <td className="whitespace-nowrap px-3 text-right tabular-nums text-zinc-500">{i.vatRate !== null ? `${fmtNumber(Number(i.vatRate))}% · ` : ""}{m(i.vatAmount)}</td>
                      <td className="whitespace-nowrap px-3 pr-4 text-right font-medium tabular-nums">{m(i.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {diff >= 0.05 && <p className="text-xs text-amber-700 dark:text-amber-300">Note: the line total ({fmtMoney(lineTotal, p.currency)}) differs from the document total — the ERP may carry a document-level discount or rounding. The document total takes precedence.</p>}
        </FadeIn>
      </div>
    </>
  );
}
