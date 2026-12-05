import { MobileFilters } from "@/components/MobileFilters";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { cityFromAddress } from "@/lib/normalize";
import { PAGE_SIZE, fmtMoney, hrefWith, lastImports, pageOf, searchKey, type SP } from "@/lib/erp-view";
import { EmptyState, PageHeader } from "@/components/ui";
import { ErpSyncNote, MissingChip, Pagination, SortChips, SortTh } from "@/components/ListControls";
import { FadeIn } from "@/components/Motion";

export const metadata = { title: "Suppliers" };

const PATH = "/suppliers";
const SORTS = { name: "name", class: "erpClass1", debit: "erpDebit", credit: "erpCredit", turnover: "erpTurnover", purchases: "purchases" } as const;
type SortKey = keyof typeof SORTS;

export default async function SuppliersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const cls = sp.class?.trim() ?? "";
  const cur = sp.currency?.trim() ?? "";
  const balanceOnly = sp.balance === "1", withPurchases = sp.purchased === "1";
  const sort: SortKey = (sp.sort && sp.sort in SORTS ? sp.sort : "name") as SortKey;
  const dir = sp.dir === "desc" ? "desc" : sp.dir === "asc" ? "asc" : sort === "name" || sort === "class" ? "asc" : "desc";
  const page = pageOf(sp);
  const sk = q ? searchKey(q) : "";

  const where: Prisma.SupplierWhereInput = {
    AND: [
      q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { erpName: { contains: q, mode: "insensitive" } },
              { erpContact: { contains: q, mode: "insensitive" } },
              { erpPhone: { contains: q } },
              { erpEmail: { contains: q, mode: "insensitive" } },
              { erpAddress: { contains: q, mode: "insensitive" } },
              { erpTaxNo: { startsWith: q.replace(/\s/g, "") } },
              { notes: { contains: q, mode: "insensitive" } },
              ...(sk ? [{ erpKey: { contains: sk } }] : []),
            ],
          }
        : {},
      cls ? (cls === "-" ? { erpClass1: null } : { erpClass1: cls }) : {},
      cur ? { erpCurrency: cur } : {},
      balanceOnly ? { OR: [{ erpDebit: { not: 0 } }, { erpCredit: { not: 0 } }] } : {},
      withPurchases ? { purchases: { some: {} } } : {},
    ],
  };
  const orderBy: Prisma.SupplierOrderByWithRelationInput[] = [
    sort === "purchases" ? { purchases: { _count: dir } } : { [SORTS[sort]]: sort === "name" ? dir : { sort: dir, nulls: "last" } },
    { name: "asc" },
  ];

  const [rows, total, allCount, classes, currencies, imports] = await Promise.all([
    prisma.supplier.findMany({
      where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: {
        id: true, name: true, erpContact: true, erpPhone: true, erpAddress: true, erpClass1: true, erpCurrency: true,
        erpDebit: true, erpCredit: true, erpTurnover: true, erpMissingSince: true, _count: { select: { purchases: true } },
      },
    }),
    prisma.supplier.count({ where }),
    prisma.supplier.count(),
    prisma.supplier.groupBy({ by: ["erpClass1"], _count: { _all: true }, orderBy: { erpClass1: "asc" } }),
    prisma.supplier.groupBy({ by: ["erpCurrency"], _count: { _all: true }, orderBy: { erpCurrency: "asc" } }),
    lastImports(["TEDARIKCI", "ALIS"]),
  ]);
  const filtered = !!(q || cls || cur || balanceOnly || withPurchases);

  return (
    <>
      <PageHeader title="Suppliers" subtitle={`${total.toLocaleString("en-US")}${filtered ? ` / ${allCount.toLocaleString("en-US")}` : ""} suppliers · from the ERP ledger report (sample data)`} action={<Link href="/purchases" className="btn-secondary">Purchases</Link>} />
      <div className="-mt-4 mb-4"><ErpSyncNote imports={imports} /></div>

      <form className="card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_140px_auto]">
        <input type="hidden" name="sort" value={sp.sort ?? ""} />
        <input type="hidden" name="dir" value={sp.dir ?? ""} />
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input name="q" defaultValue={q} placeholder="Title, contact, phone, tax no, address…" className="input pl-9" />
        </div>
        <MobileFilters active={[cls, cur, balanceOnly, withPurchases].filter(Boolean).length}>
        <select name="class" defaultValue={cls} className="input" aria-label="Class">
          <option value="">All classes</option>
          {classes.map((c) => <option key={c.erpClass1 ?? "-"} value={c.erpClass1 ?? "-"}>{c.erpClass1 ?? "(no class)"} · {c._count._all}</option>)}
        </select>
        <select name="currency" defaultValue={cur} className="input" aria-label="Currency">
          <option value="">All currencies</option>
          {currencies.map((c) => c.erpCurrency && <option key={c.erpCurrency} value={c.erpCurrency}>{c.erpCurrency} · {c._count._all}</option>)}
        </select>
        </MobileFilters>
        <button className="btn-secondary min-h-11 sm:min-h-0">Search</button>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-600 dark:text-zinc-300 sm:col-span-2 lg:col-span-4">
          <label className="flex items-center gap-2"><input type="checkbox" name="balance" value="1" defaultChecked={balanceOnly} className="h-4 w-4 accent-brand-500" /> With a balance</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="purchased" value="1" defaultChecked={withPurchases} className="h-4 w-4 accent-brand-500" /> With purchases</label>
          {filtered && <Link href={PATH} className="text-xs text-zinc-400 hover:text-brand-600">Clear filters</Link>}
        </div>
      </form>

      {rows.length === 0 ? (
        <EmptyState title={filtered ? "No matching suppliers" : "No suppliers yet"} text="ERP import is disabled in this demo build; suppliers are sample data refreshed every night." />
      ) : (
        <FadeIn>
          <SortChips path={PATH} sp={sp} current={sort} dir={dir} fields={[{ label: "Title", field: "name", firstDir: "asc" }, { label: "Turnover", field: "turnover" }, { label: "Purchases", field: "purchases" }, { label: "Debit", field: "debit" }, { label: "Credit", field: "credit" }]} />
          {/* Phone: card list */}
          <ul className="space-y-2 sm:hidden" data-testid="supplier-cards">
            {rows.map((s) => (
              <li key={s.id} className="card p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/suppliers/${s.id}`} className="min-w-0 font-medium leading-snug hover:text-brand-600">{s.name}</Link>
                  <div className="shrink-0 text-right text-sm font-semibold tabular-nums">{fmtMoney(s.erpTurnover, s.erpCurrency)}<div className="text-[11px] font-normal text-zinc-400">turnover</div></div>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">{s.erpMissingSince && <MissingChip />}{[cityFromAddress(s.erpAddress), s.erpContact, s.erpPhone].filter(Boolean).join(" · ")}</div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 tabular-nums">
                  {Number(s.erpDebit ?? 0) !== 0 && <span>Debit {fmtMoney(s.erpDebit, s.erpCurrency)}</span>}
                  {Number(s.erpCredit ?? 0) !== 0 && <span>Credit {fmtMoney(s.erpCredit, s.erpCurrency)}</span>}
                  {s._count.purchases > 0 && <Link href={hrefWith("/purchases", {}, { supplier: s.id })} className="font-medium text-brand-600 dark:text-brand-400">{s._count.purchases} purchases →</Link>}
                </div>
              </li>
            ))}
          </ul>
          <div className="card hidden overflow-x-auto sm:block">
            <table className="w-full text-sm">
              <thead className="border-b border-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
                <tr>
                  <SortTh label="Title" field="name" path={PATH} sp={sp} current={sort} dir={dir} firstDir="asc" className="pl-4" />
                  <th className="px-3 py-2.5 font-medium">City</th>
                  <SortTh label="Class" field="class" path={PATH} sp={sp} current={sort} dir={dir} firstDir="asc" />
                  <th className="px-3 py-2.5 font-medium">Phone</th>
                  <SortTh label="Debit" field="debit" path={PATH} sp={sp} current={sort} dir={dir} className="text-right" />
                  <SortTh label="Credit" field="credit" path={PATH} sp={sp} current={sort} dir={dir} className="text-right" />
                  <SortTh label="Turnover" field="turnover" path={PATH} sp={sp} current={sort} dir={dir} className="text-right" />
                  <SortTh label="Purchases" field="purchases" path={PATH} sp={sp} current={sort} dir={dir} className="pr-4 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rows.map((s) => (
                  <tr key={s.id} className="transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="max-w-[340px] px-3 py-2.5 pl-4">
                      <Link href={`/suppliers/${s.id}`} className="block truncate font-medium hover:text-brand-600 dark:hover:text-brand-400">{s.name}</Link>
                      <div className="flex items-center gap-1.5 truncate text-xs text-zinc-500">{s.erpMissingSince && <MissingChip />}<span className="truncate">{s.erpContact ?? ""}</span></div>
                    </td>
                    <td className="whitespace-nowrap px-3 text-zinc-600 dark:text-zinc-300">{cityFromAddress(s.erpAddress) ?? "—"}</td>
                    <td className="max-w-[160px] truncate px-3 text-xs text-zinc-500">{s.erpClass1 ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 text-xs text-zinc-500">{s.erpPhone ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtMoney(s.erpDebit, s.erpCurrency)}</td>
                    <td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtMoney(s.erpCredit, s.erpCurrency)}</td>
                    <td className="whitespace-nowrap px-3 text-right tabular-nums text-zinc-600 dark:text-zinc-300">{fmtMoney(s.erpTurnover, s.erpCurrency)}</td>
                    <td className="px-3 pr-4 text-right tabular-nums">
                      {s._count.purchases ? <Link href={hrefWith("/purchases", {}, { supplier: s.id })} className="text-brand-600 hover:underline dark:text-brand-400">{s._count.purchases}</Link> : <span className="text-zinc-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination path={PATH} sp={sp} page={page} total={total} pageSize={PAGE_SIZE} />
          <p className="mt-3 text-xs text-zinc-400">Amounts are shown in each supplier&apos;s own currency (TRY/EUR/USD); different currencies are never summed.</p>
        </FadeIn>
      )}
    </>
  );
}
