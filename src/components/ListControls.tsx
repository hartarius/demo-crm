import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { ErpKind } from "@prisma/client";
import { hrefWith, type SP } from "@/lib/erp-view";
import { fmtDateTime } from "@/lib/format";

/** Tıklanınca sıralayan tablo başlığı (?sirala=alan&yon=asc|desc) */
export function SortTh({ label, field, path, sp, current, dir, className = "", firstDir = "desc" }: {
  label: string; field: string; path: string; sp: SP; current: string; dir: "asc" | "desc"; className?: string; firstDir?: "asc" | "desc";
}) {
  const active = current === field;
  const next = active ? (dir === "asc" ? "desc" : "asc") : firstDir;
  const Icon = active ? (dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <th className={`whitespace-nowrap px-3 py-2.5 font-medium ${className}`} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}>
      <Link href={hrefWith(path, sp, { sirala: field, yon: next, sayfa: null })} className={`inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-white ${active ? "text-zinc-900 dark:text-white" : ""}`}>
        {label}<Icon className={`h-3 w-3 ${active ? "" : "opacity-40"}`} />
      </Link>
    </th>
  );
}

export function Pagination({ path, sp, page, total, pageSize }: { path: string; sp: SP; page: number; total: number; pageSize: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1, to = Math.min(total, page * pageSize);
  const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Sayfalar">
      <span className="text-zinc-500">{from.toLocaleString("tr-TR")}–{to.toLocaleString("tr-TR")} / {total.toLocaleString("tr-TR")}</span>
      <div className="flex items-center gap-1">
        {page > 1 ? <Link className="btn-ghost px-2" href={hrefWith(path, sp, { sayfa: String(page - 1) })} aria-label="Önceki"><ChevronLeft className="h-4 w-4" /></Link> : <span className="btn-ghost px-2 opacity-30"><ChevronLeft className="h-4 w-4" /></span>}
        {nums.map((n, i) => (
          <span key={n} className="flex items-center">
            {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-zinc-400">…</span>}
            <Link href={hrefWith(path, sp, { sayfa: n === 1 ? null : String(n) })} className={`min-w-8 rounded-lg px-2 py-1 text-center tabular-nums ${n === page ? "bg-brand-500 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}>{n}</Link>
          </span>
        ))}
        {page < pages ? <Link className="btn-ghost px-2" href={hrefWith(path, sp, { sayfa: String(page + 1) })} aria-label="Sonraki"><ChevronRight className="h-4 w-4" /></Link> : <span className="btn-ghost px-2 opacity-30"><ChevronRight className="h-4 w-4" /></span>}
      </div>
    </nav>
  );
}

const KIND_LABEL: Record<ErpKind, string> = { MUSTERI: "müşteri", TEDARIKCI: "tedarikçi", ALIS: "alış", SATIS: "satış" };

/** "Son ERP aktarımı" bilgisi */
export function ErpSyncNote({ imports }: { imports: { kind: ErpKind; createdAt: Date }[] }) {
  if (!imports.length) return <span className="inline-flex items-center gap-1 text-xs text-zinc-400"><RefreshCw className="h-3 w-3" /> Henüz ERP aktarımı yapılmadı</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
      <RefreshCw className="h-3 w-3" /> Son ERP aktarımı:
      {imports.map((i) => <span key={i.kind} className="chip bg-zinc-100 font-normal text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{KIND_LABEL[i.kind]} · {fmtDateTime(i.createdAt)}</span>)}
    </span>
  );
}

export function ErpChip() {
  return <span className="chip bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300" title="ERP'den (muhasebe yazılımı) aktarıldı">ERP</span>;
}

export function MissingChip() {
  return <span className="chip bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" title="Son ERP raporunda yok">ERP'de yok</span>;
}

/** Etiket/değer listesi (boş değerler gizlenir) */
export function InfoList({ items }: { items: [string, React.ReactNode][] }) {
  const shown = items.filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== "—");
  if (!shown.length) return <p className="text-sm text-zinc-500">Bilgi yok.</p>;
  return (
    <dl className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
      {shown.map(([l, v]) => (
        <div key={l} className="flex items-start justify-between gap-4 py-2">
          <dt className="shrink-0 text-zinc-500">{l}</dt>
          <dd className="min-w-0 break-words text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Telefonda tablo başlıkları gizlenince aynı sıralamayı veren yatay kaydırmalı çipler */
export function SortChips({ fields, path, sp, current, dir }: {
  fields: { label: string; field: string; firstDir?: "asc" | "desc" }[]; path: string; sp: SP; current: string; dir: "asc" | "desc";
}) {
  return (
    <div className="-mx-1 mb-3 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 text-xs sm:hidden" aria-label="Sırala">
      <span className="shrink-0 text-zinc-500">Sırala:</span>
      {fields.map(({ label, field, firstDir = "desc" }) => {
        const active = current === field;
        const next = active ? (dir === "asc" ? "desc" : "asc") : firstDir;
        const Icon = active ? (dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
        return (
          <Link key={field} href={hrefWith(path, sp, { sirala: field, yon: next, sayfa: null })} className={`chip shrink-0 gap-1 border py-1.5 ${active ? "border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300" : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"}`}>
            {label}<Icon className={`h-3 w-3 ${active ? "" : "opacity-40"}`} />
          </Link>
        );
      })}
    </div>
  );
}
