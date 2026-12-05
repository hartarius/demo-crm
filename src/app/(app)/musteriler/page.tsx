import { MobileFilters } from "@/components/MobileFilters";
import Link from "next/link";
import { isAdminUser } from "@/lib/auth";
import { ChatHint } from "@/components/ChatHint";
import type { Prisma } from "@prisma/client";
import { Plus, Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { OPEN_STATUSES } from "@/lib/jobs";
import { PAGE_SIZE, fmtMoney, hrefWith, lastImports, pageOf, searchKey, type SP } from "@/lib/erp-view";
import { EmptyState, PageHeader } from "@/components/ui";
import { ErpChip, ErpSyncNote, MissingChip, Pagination, SortChips, SortTh } from "@/components/ListControls";
import { FadeIn } from "@/components/Motion";

export const metadata = { title: "Müşteriler" };

const PATH = "/musteriler";
const SORTS = {
  ad: "companyName", sehir: "city", sinif: "erpClass1", borc: "erpDebit", alacak: "erpCredit",
  vade: "erpOverdueBalance", ciro: "erpTurnover", tahsilat: "erpLastCollection", guncel: "updatedAt",
} as const;
type SortKey = keyof typeof SORTS;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const admin = await isAdminUser();
  const q = sp.q?.trim() ?? "";
  const city = sp.sehir?.trim() ?? "";
  const cls = sp.sinif?.trim() ?? "";
  const kaynak = sp.kaynak === "erp" || sp.kaynak === "manuel" ? sp.kaynak : "";
  const openOnly = sp.acik === "1", balanceOnly = sp.bakiye === "1", overdueOnly = sp.vade === "1";
  const sort: SortKey = (sp.sirala && sp.sirala in SORTS ? sp.sirala : "ad") as SortKey;
  const dir = sp.yon === "desc" ? "desc" : sp.yon === "asc" ? "asc" : sort === "ad" || sort === "sehir" || sort === "sinif" ? "asc" : "desc";
  const page = pageOf(sp);

  let arrayMatchIds: string[] = [];
  if (q) {
    const like = `%${q.replace(/[%_]/g, "")}%`;
    const digits = q.replace(/\D/g, "");
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Customer"
      WHERE array_to_string(emails, ' ') ILIKE ${like}
         OR array_to_string(phones, ' ') ILIKE ${like}
         OR (${digits.length >= 3} AND regexp_replace(array_to_string(phones, ' '), '\\D', '', 'g') LIKE ${"%" + digits + "%"})`;
    arrayMatchIds = rows.map((r) => r.id);
  }
  const sk = q ? searchKey(q) : "";

  const where: Prisma.CustomerWhereInput = {
    AND: [
      q
        ? {
            OR: [
              { companyName: { contains: q, mode: "insensitive" } },
              { contactName: { contains: q, mode: "insensitive" } },
              { city: { contains: q, mode: "insensitive" } },
              { source: { contains: q, mode: "insensitive" } },
              { notes: { contains: q, mode: "insensitive" } },
              { erpTaxNo: { startsWith: q.replace(/\s/g, "") } },
              { erpAddress: { contains: q, mode: "insensitive" } },
              { erpContact: { contains: q, mode: "insensitive" } },
              ...(sk ? [{ erpKey: { contains: sk } }] : []),
              { id: { in: arrayMatchIds } },
            ],
          }
        : {},
      city ? { city: { equals: city, mode: "insensitive" } } : {},
      cls ? (cls === "-" ? { erpKey: { not: null }, erpClass1: null } : { erpClass1: cls }) : {},
      kaynak === "erp" ? { erpKey: { not: null } } : kaynak === "manuel" ? { erpKey: null } : {},
      openOnly ? { jobs: { some: { status: { in: OPEN_STATUSES } } } } : {},
      balanceOnly ? { OR: [{ erpDebit: { not: 0 } }, { erpCredit: { not: 0 } }] } : {},
      overdueOnly ? { OR: [{ erpOverdueBalance: { gt: 0 } }, { erpOverdueDays: { gt: 0 } }] } : {},
    ],
  };

  const orderBy: Prisma.CustomerOrderByWithRelationInput[] = [
    { [SORTS[sort]]: sort === "ad" ? dir : { sort: dir, nulls: "last" } },
    { companyName: "asc" },
  ];

  const [customers, total, cities, classes, allCount, imports] = await Promise.all([
    prisma.customer.findMany({
      where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: {
        id: true, companyName: true, contactName: true, city: true, phones: true, isSample: true, erpKey: true, erpMissingSince: true,
        erpClass1: true, erpCurrency: true, erpDebit: true, erpCredit: true, erpOverdueBalance: true, erpOverdueDays: true, erpTurnover: true,
        _count: { select: { jobs: true } },
      },
    }),
    prisma.customer.count({ where }),
    prisma.customer.findMany({ where: { city: { not: null } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
    prisma.customer.groupBy({ by: ["erpClass1"], where: { erpKey: { not: null } }, _count: { _all: true }, orderBy: { erpClass1: "asc" } }),
    prisma.customer.count(),
    lastImports(["MUSTERI"]),
  ]);
  const filtered = !!(q || city || cls || kaynak || openOnly || balanceOnly || overdueOnly);

  return (
    <>
      <PageHeader
        title="Müşteriler"
        subtitle={`${total.toLocaleString("tr-TR")}${filtered ? ` / ${allCount.toLocaleString("tr-TR")}` : ""} müşteri · yalnızca giriş yapan yöneticiler görebilir`}
        action={admin ? <Link href="/musteriler/yeni" className="btn-primary"><Plus className="h-4 w-4" /> Yeni müşteri</Link> : <ChatHint />}
      />
      <div className="-mt-4 mb-4"><ErpSyncNote imports={imports} /></div>

      <form className="card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_160px_200px_150px]">
        <input type="hidden" name="sirala" value={sp.sirala ?? ""} />
        <input type="hidden" name="yon" value={sp.yon ?? ""} />
        <div className="relative sm:col-span-2 lg:col-span-3 xl:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input name="q" defaultValue={q} placeholder="Firma, kişi, telefon, e-posta, vergi no, adres, not…" className="input pl-9" />
        </div>
        <MobileFilters active={[city, cls, kaynak, balanceOnly, overdueOnly, openOnly].filter(Boolean).length}>
        <select name="sehir" defaultValue={city} className="input" aria-label="Şehir">
          <option value="">Tüm şehirler</option>
          {cities.map((c) => c.city && <option key={c.city} value={c.city}>{c.city}</option>)}
        </select>
        <select name="sinif" defaultValue={cls} className="input" aria-label="Sınıf">
          <option value="">Tüm sınıflar</option>
          {classes.map((c) => <option key={c.erpClass1 ?? "-"} value={c.erpClass1 ?? "-"}>{c.erpClass1 ?? "(sınıfsız)"} · {c._count._all}</option>)}
        </select>
        <select name="kaynak" defaultValue={kaynak} className="input" aria-label="Kaynak">
          <option value="">ERP + elle</option>
          <option value="erp">Yalnızca ERP</option>
          <option value="manuel">Yalnızca elle girilen</option>
        </select>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-600 dark:text-zinc-300 sm:col-span-2 lg:col-span-2 xl:col-span-3">
          <label className="flex items-center gap-2"><input type="checkbox" name="bakiye" value="1" defaultChecked={balanceOnly} className="h-4 w-4 accent-brand-500" /> Bakiyesi olanlar</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="vade" value="1" defaultChecked={overdueOnly} className="h-4 w-4 accent-brand-500" /> Vadesi geçmiş</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="acik" value="1" defaultChecked={openOnly} className="h-4 w-4 accent-brand-500" /> Açık işi olanlar</label>
          {filtered && <Link href={PATH} className="text-xs text-zinc-400 hover:text-brand-600">Filtreleri temizle</Link>}
        </div>
        </MobileFilters>
        <button className="btn-secondary min-h-11 sm:min-h-0">Ara</button>
      </form>

      {customers.length === 0 ? (
        <EmptyState title={filtered ? "Eşleşen müşteri yok" : "Henüz müşteri yok"} text="Yeni müşteri ekleyin ya da örnek verilerin yenilenmesini bekleyin (her gece sıfırlanır)." {...(admin ? { href: "/musteriler/yeni", cta: "Müşteri ekle" } : {})} />
      ) : (
        <FadeIn>
          <SortChips path={PATH} sp={sp} current={sort} dir={dir} fields={[{ label: "Firma", field: "ad", firstDir: "asc" }, { label: "Ciro", field: "ciro" }, { label: "Vadesi geçen", field: "vade" }, { label: "Borç", field: "borc" }, { label: "Alacak", field: "alacak" }, { label: "Şehir", field: "sehir", firstDir: "asc" }]} />
          {/* Telefon: kart listesi */}
          <ul className="space-y-2 sm:hidden" data-testid="customer-cards">
            {customers.map((c) => (
              <li key={c.id}>
                <Link href={`/musteriler/${c.id}`} className="card block p-3.5 active:bg-zinc-50 dark:active:bg-zinc-800/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium leading-snug">{c.companyName}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                        {c.isSample && <span className="chip bg-yellow-100 px-1.5 py-0 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300">ÖRNEK</span>}
                        {c.erpKey ? (c.erpMissingSince ? <MissingChip /> : null) : !c.isSample && <span className="chip bg-zinc-100 px-1.5 py-0 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">elle</span>}
                        {[c.city, c.contactName].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                    {c.erpKey && <div className="shrink-0 text-right text-sm font-semibold tabular-nums">{fmtMoney(c.erpTurnover, c.erpCurrency)}<div className="text-[11px] font-normal text-zinc-400">ciro</div></div>}
                  </div>
                  {(c.erpKey || c.phones[0] || c._count.jobs > 0) && (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 tabular-nums">
                      {c.phones[0] && <span>{c.phones[0]}</span>}
                      {c.erpKey && Number(c.erpDebit ?? 0) !== 0 && <span>Borç {fmtMoney(c.erpDebit, c.erpCurrency)}</span>}
                      {c.erpKey && Number(c.erpCredit ?? 0) !== 0 && <span>Alacak {fmtMoney(c.erpCredit, c.erpCurrency)}</span>}
                      {Number(c.erpOverdueBalance ?? 0) > 0 && <span className="font-medium text-red-600 dark:text-red-400">Vadesi geçen {fmtMoney(c.erpOverdueBalance, c.erpCurrency)}{Number(c.erpOverdueDays ?? 0) > 0 ? ` · ${c.erpOverdueDays} gün` : ""}</span>}
                      {c._count.jobs > 0 && <span>{c._count.jobs} iş</span>}
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <div className="card hidden overflow-x-auto sm:block">
            <table className="w-full text-sm">
              <thead className="border-b border-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
                <tr>
                  <SortTh label="Firma" field="ad" path={PATH} sp={sp} current={sort} dir={dir} firstDir="asc" className="pl-4" />
                  <SortTh label="Şehir" field="sehir" path={PATH} sp={sp} current={sort} dir={dir} firstDir="asc" />
                  <SortTh label="Sınıf" field="sinif" path={PATH} sp={sp} current={sort} dir={dir} firstDir="asc" />
                  <th className="px-3 py-2.5 font-medium">Telefon</th>
                  <SortTh label="Borç" field="borc" path={PATH} sp={sp} current={sort} dir={dir} className="text-right" />
                  <SortTh label="Alacak" field="alacak" path={PATH} sp={sp} current={sort} dir={dir} className="text-right" />
                  <SortTh label="Vadesi geçen" field="vade" path={PATH} sp={sp} current={sort} dir={dir} className="text-right" />
                  <SortTh label="Ciro" field="ciro" path={PATH} sp={sp} current={sort} dir={dir} className="text-right" />
                  <th className="px-3 py-2.5 pr-4 text-right font-medium">İş</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {customers.map((c) => (
                  <tr key={c.id} className="transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="max-w-[320px] px-3 py-2.5 pl-4">
                      <Link href={`/musteriler/${c.id}`} className="block truncate font-medium hover:text-brand-600 dark:hover:text-brand-400">{c.companyName}</Link>
                      <div className="flex items-center gap-1.5 truncate text-xs text-zinc-500">
                        {c.isSample && <span className="chip bg-yellow-100 px-1.5 py-0 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300">ÖRNEK</span>}
                        {c.erpKey ? (c.erpMissingSince ? <MissingChip /> : null) : !c.isSample && <span className="chip bg-zinc-100 px-1.5 py-0 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">elle</span>}
                        <span className="truncate">{c.contactName ?? ""}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 text-zinc-600 dark:text-zinc-300">{c.city ?? "—"}</td>
                    <td className="max-w-[160px] truncate px-3 text-xs text-zinc-500">{c.erpClass1 ?? (c.erpKey ? "—" : "")}</td>
                    <td className="whitespace-nowrap px-3 text-xs text-zinc-500">{c.phones[0] ?? "—"}{c.phones.length > 1 && <span className="text-zinc-400"> +{c.phones.length - 1}</span>}</td>
                    <td className="whitespace-nowrap px-3 text-right tabular-nums">{c.erpKey ? fmtMoney(c.erpDebit, c.erpCurrency) : ""}</td>
                    <td className="whitespace-nowrap px-3 text-right tabular-nums">{c.erpKey ? fmtMoney(c.erpCredit, c.erpCurrency) : ""}</td>
                    <td className={`whitespace-nowrap px-3 text-right tabular-nums ${Number(c.erpOverdueBalance ?? 0) > 0 ? "font-medium text-red-600 dark:text-red-400" : ""}`}>
                      {c.erpKey ? fmtMoney(c.erpOverdueBalance, c.erpCurrency) : ""}
                      {Number(c.erpOverdueDays ?? 0) > 0 && <div className="text-[11px] font-normal text-zinc-400">{c.erpOverdueDays} gün</div>}
                    </td>
                    <td className="whitespace-nowrap px-3 text-right tabular-nums text-zinc-600 dark:text-zinc-300">{c.erpKey ? fmtMoney(c.erpTurnover, c.erpCurrency) : ""}</td>
                    <td className="px-3 pr-4 text-right tabular-nums text-zinc-500">{c._count.jobs || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination path={PATH} sp={sp} page={page} total={total} pageSize={PAGE_SIZE} />
          <p className="mt-3 text-xs text-zinc-400">Borç / Alacak / Ciro ERP (muhasebe yazılımı) cari raporundandır ve her müşterinin kendi para biriminde gösterilir. <ErpChip /> kayıtların ERP alanları örnek veridir; notlar ve işler korunur.</p>
        </FadeIn>
      )}
    </>
  );
}
