import Link from "next/link";
import { fmtDateShort } from "@/lib/format";
import { fmtMoney } from "@/lib/erp-view";

export type Totals = { currency: string; count: number; gross: number; discount: number; net: number; vat: number; total: number }[];

/** Totals card per currency — different currencies are never summed */
export function PurchaseTotals({ totals }: { totals: Totals }) {
  if (!totals.length) return null;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {totals.map((t) => (
        <div key={t.currency} className="card p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span className="chip bg-zinc-100 font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">{t.currency}</span>
            <span>{t.count.toLocaleString("en-US")} documents</span>
          </div>
          <div className="mt-2 text-xl font-semibold tabular-nums">{fmtMoney(t.total, t.currency)}</div>
          <div className="text-xs text-zinc-500">Total incl. VAT</div>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
            <dt className="text-zinc-400">Amount</dt><dd className="text-right">{fmtMoney(t.gross, t.currency)}</dd>
            <dt className="text-zinc-400">Discount</dt><dd className="text-right">{fmtMoney(t.discount, t.currency)}</dd>
            <dt className="text-zinc-400">Net</dt><dd className="text-right">{fmtMoney(t.net, t.currency)}</dd>
            <dt className="text-zinc-400">VAT</dt><dd className="text-right">{fmtMoney(t.vat, t.currency)}</dd>
          </dl>
        </div>
      ))}
    </div>
  );
}

type Row = {
  id: string; date: Date; documentNo: string | null; supplierName: string; supplierId: string | null; isReturn: boolean; status: string | null;
  currency: string; netAmount: { toString(): string } | null; vatAmount: { toString(): string } | null; totalAmount: { toString(): string } | null;
  erpMissingSince: Date | null; _count?: { items: number };
};

export function ReturnChip() {
  return <span className="chip bg-amber-100 px-1.5 py-0 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">Return</span>;
}

export function PurchaseTable({ rows, showSupplier = true, head }: { rows: Row[]; showSupplier?: boolean; head?: React.ReactNode }) {
  return (
    <>
    {/* Phone: card list */}
    <ul className="space-y-2 sm:hidden" data-testid="purchase-cards">
      {rows.map((p) => (
        <li key={p.id} className="card p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link href={`/purchases/${p.id}`} className="font-medium hover:text-brand-600">{p.documentNo ?? <span className="italic text-zinc-400">(no document no)</span>}</Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 tabular-nums">
                {fmtDateShort(p.date)}
                {p._count && <span>· {p._count.items} lines</span>}
                {p.isReturn && <ReturnChip />}
                {p.erpMissingSince && <span className="chip bg-red-100 px-1.5 py-0 text-red-700 dark:bg-red-500/15 dark:text-red-300">Not in ERP</span>}
              </div>
            </div>
            <div className={`shrink-0 text-right font-semibold tabular-nums ${p.isReturn ? "text-amber-700 dark:text-amber-300" : ""}`}>
              {fmtMoney(p.totalAmount, p.currency)}
              <div className="text-[11px] font-normal text-zinc-400">Net {fmtMoney(p.netAmount, p.currency)}</div>
            </div>
          </div>
          {showSupplier && (
            <div className="mt-1.5 text-sm">
              {p.supplierId ? <Link href={`/suppliers/${p.supplierId}`} className="text-zinc-700 hover:text-brand-600 dark:text-zinc-300">{p.supplierName}</Link> : <span className="text-zinc-500">{p.supplierName} <span className="chip bg-zinc-100 px-1.5 py-0 text-[10px] text-zinc-500 dark:bg-zinc-800">unmatched</span></span>}
            </div>
          )}
        </li>
      ))}
    </ul>
    <div className="card hidden overflow-x-auto sm:block">
      <table className="w-full text-sm">
        <thead className="border-b border-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
          {head ?? (
            <tr>
              <th className="px-3 py-2.5 pl-4 font-medium">Date</th>
              <th className="px-3 py-2.5 font-medium">Document no</th>
              {showSupplier && <th className="px-3 py-2.5 font-medium">Supplier</th>}
              <th className="px-3 py-2.5 text-right font-medium">Net</th>
              <th className="px-3 py-2.5 text-right font-medium">VAT</th>
              <th className="px-3 py-2.5 pr-4 text-right font-medium">Total</th>
            </tr>
          )}
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map((p) => (
            <tr key={p.id} className="transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
              <td className="whitespace-nowrap px-3 py-2.5 pl-4 tabular-nums text-zinc-600 dark:text-zinc-300">{fmtDateShort(p.date)}</td>
              <td className="whitespace-nowrap px-3">
                <Link href={`/purchases/${p.id}`} className="font-medium hover:text-brand-600 dark:hover:text-brand-400">{p.documentNo ?? <span className="italic text-zinc-400">(no document no)</span>}</Link>{" "}
                {p.isReturn && <ReturnChip />}
                {p.erpMissingSince && <span className="chip bg-red-100 px-1.5 py-0 text-red-700 dark:bg-red-500/15 dark:text-red-300">Not in ERP</span>}
                {p._count && <span className="ml-1 text-[11px] text-zinc-400">{p._count.items} lines</span>}
              </td>
              {showSupplier && (
                <td className="max-w-[300px] truncate px-3">
                  {p.supplierId ? <Link href={`/suppliers/${p.supplierId}`} className="hover:text-brand-600 dark:hover:text-brand-400">{p.supplierName}</Link> : <span className="text-zinc-500" title="Not matched to a supplier in the list">{p.supplierName} <span className="chip bg-zinc-100 px-1.5 py-0 text-[10px] text-zinc-500 dark:bg-zinc-800">unmatched</span></span>}
                </td>
              )}
              <td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtMoney(p.netAmount, p.currency)}</td>
              <td className="whitespace-nowrap px-3 text-right tabular-nums text-zinc-500">{fmtMoney(p.vatAmount, p.currency)}</td>
              <td className={`whitespace-nowrap px-3 pr-4 text-right font-medium tabular-nums ${p.isReturn ? "text-amber-700 dark:text-amber-300" : ""}`}>{fmtMoney(p.totalAmount, p.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
