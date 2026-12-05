import { MobileFilters } from "@/components/MobileFilters";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { BotBadge, EmptyState, PageHeader } from "@/components/ui";
import { Stagger, StaggerItem } from "@/components/Motion";

export const metadata = { title: "Raporlar" };
const PAGE = 20;

type SP = Promise<Record<string, string | undefined>>;

function snippet(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^\s*\|.*$/gm, " ")
    .replace(/[#>*_`|[\]()-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

export default async function ReportsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const bots = await prisma.bot.findMany({ orderBy: { createdAt: "asc" } });
  const bot = bots.find((b) => b.slug === sp.bot);

  const where: Prisma.ReportWhereInput = {
    ...(bot ? { botId: bot.id } : {}),
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { body: { contains: q, mode: "insensitive" } }, { tags: { has: q } }] } : {}),
    ...(sp.etiket ? { tags: { has: sp.etiket } } : {}),
    ...(sp.baslangic || sp.bitis
      ? {
          reportDate: {
            ...(sp.baslangic && /^\d{4}-\d{2}-\d{2}$/.test(sp.baslangic) ? { gte: new Date(`${sp.baslangic}T00:00:00+03:00`) } : {}),
            ...(sp.bitis && /^\d{4}-\d{2}-\d{2}$/.test(sp.bitis) ? { lte: new Date(`${sp.bitis}T23:59:59+03:00`) } : {}),
          },
        }
      : {}),
  };

  const [total, reports] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({ where, orderBy: { reportDate: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { bot: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    u.set("sayfa", String(p));
    return `?${u}`;
  };

  return (
    <>
      <PageHeader title="Raporlar" subtitle={`${total} rapor · botların gönderdiği tüm raporlar`} />

      <form className="card mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(0,1fr)_180px_150px_150px_auto]">
        <div className="relative sm:col-span-2 lg:col-span-3 xl:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input name="q" defaultValue={q} placeholder="Başlık, içerik veya etiket ara…" className="input pl-9" />
        </div>
        <MobileFilters active={[sp.bot, sp.baslangic, sp.bitis].filter(Boolean).length}>
        <select name="bot" defaultValue={sp.bot ?? ""} className="input">
          <option value="">Tüm botlar</option>
          {bots.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}
        </select>
        <input type="date" name="baslangic" defaultValue={sp.baslangic} className="input" aria-label="Başlangıç tarihi" />
        <input type="date" name="bitis" defaultValue={sp.bitis} className="input" aria-label="Bitiş tarihi" />
        </MobileFilters>
        <div className="flex gap-2">
          <button className="btn-primary flex-1">Filtrele</button>
          <Link href="/raporlar" className="btn-secondary">Temizle</Link>
        </div>
      </form>

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/raporlar" className={`chip border ${!bot ? "border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300" : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"}`}>Tümü</Link>
        {bots.map((b) => (
          <Link key={b.id} href={`/raporlar?bot=${b.slug}`} className={`chip border ${bot?.id === b.id ? "border-transparent text-white" : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"}`} style={bot?.id === b.id ? { background: b.color } : undefined}>
            {b.name}
          </Link>
        ))}
      </div>

      {reports.length === 0 ? (
        <EmptyState title="Rapor bulunamadı" text="Filtreleri değiştirin ya da botların rapor göndermesini bekleyin." />
      ) : (
        <Stagger className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {reports.map((r) => (
            <StaggerItem key={r.id}>
              <Link href={`/raporlar/${r.id}`} className="card group block h-full p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:hover:border-brand-500/30">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <BotBadge name={r.bot.name} color={r.bot.color} />
                  <span className="text-xs text-zinc-500">{fmtDate(r.reportDate)}</span>
                </div>
                <h3 className="mb-1 line-clamp-2 font-semibold group-hover:text-brand-600 dark:group-hover:text-brand-400">{r.title}</h3>
                <p className="line-clamp-2 text-sm text-zinc-500">{snippet(r.body)}</p>
                {r.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {r.tags.slice(0, 5).map((t) => <span key={t} className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">#{t}</span>)}
                  </div>
                )}
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2 text-sm">
          {page > 1 && <Link href={qs(page - 1)} className="btn-secondary">‹ Önceki</Link>}
          <span className="text-zinc-500">Sayfa {page} / {pages}</span>
          {page < pages && <Link href={qs(page + 1)} className="btn-secondary">Sonraki ›</Link>}
        </div>
      )}
    </>
  );
}
