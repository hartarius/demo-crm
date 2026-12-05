import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { prisma } from "@/lib/db";
import { fmtDate, isoDay } from "@/lib/format";
import { fmtInt, fmtMoney } from "@/lib/money";

/** Sales summary (ERP sales invoices) on the customer card — currencies are shown separately */
export async function CustomerSales({ customerId }: { customerId: string }) {
  const where = { customerId, erpMissingSince: null };
  const [totals, recent, items] = await Promise.all([
    prisma.sale.groupBy({ by: ["currency"], where, _sum: { netAmount: true, totalAmount: true }, _count: { _all: true }, _min: { date: true }, _max: { date: true } }),
    prisma.sale.findMany({ where, orderBy: { date: "desc" }, take: 8, select: { id: true, date: true, documentNo: true, currency: true, netAmount: true, _count: { select: { items: true } } } }),
    prisma.$queryRaw<{ productName: string; currency: string; qty: unknown; net: unknown }[]>`
      SELECT i."productName", s."currency", sum(i."quantity") AS qty, sum(i."netAmount") AS net
      FROM "SaleItem" i JOIN "Sale" s ON s."id" = i."saleId"
      WHERE s."customerId" = ${customerId} AND s."erpMissingSince" IS NULL
      GROUP BY 1, 2 ORDER BY sum(i."netAmount") DESC NULLS LAST LIMIT 8`,
  ]);
  if (!totals.length) return null;
  totals.sort((a, b) => b._count._all - a._count._all);
  return (
    <div className="card p-5" data-testid="customer-sales">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Sales <span className="text-sm font-normal text-zinc-500">(ERP)</span></h2>
        <Link href={`/analytics/customers?customer=${encodeURIComponent(customerId)}&currency=${encodeURIComponent(totals[0].currency)}&period=custom&from=${isoDay(totals[0]._min.date!)}`} className="btn-secondary px-3 py-1 text-xs">
          <BarChart3 className="h-3.5 w-3.5" /> Open in analytics
        </Link>
      </div>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {totals.map((t) => (
          <div key={t.currency} className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
            <div className="text-xs text-zinc-500">{t.currency} · {fmtInt(t._count._all)} invoices</div>
            <div className="text-lg font-semibold tabular-nums">{fmtMoney(t._sum.netAmount, t.currency)}</div>
            <div className="text-xs text-zinc-500">Excl. VAT · {fmtDate(t._min.date)} – {fmtDate(t._max.date)}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <h3 className="label">Top purchases</h3>
          <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
            {items.map((i) => (
              <li key={i.productName + i.currency} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 truncate" title={i.productName}>{i.productName}</span>
                <span className="shrink-0 text-right tabular-nums text-xs text-zinc-500">{fmtInt(Number(i.qty ?? 0))} pcs · {fmtMoney(Number(i.net ?? 0), i.currency, 0)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="label">Recent invoices</h3>
          <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
            {recent.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 truncate"><span className="text-xs text-zinc-500">{fmtDate(s.date)}</span> · {s.documentNo ?? "—"} <span className="text-xs text-zinc-400">({s._count.items} lines)</span></span>
                <span className="shrink-0 tabular-nums">{fmtMoney(s.netAmount, s.currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
