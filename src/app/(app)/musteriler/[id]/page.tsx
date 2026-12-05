import Link from "next/link";
import { isAdminUser } from "@/lib/auth";
import { ChatHint } from "@/components/ChatHint";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MapPin, Pencil, Phone, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { fmtDateTime, fmtTRY, isoDay } from "@/lib/format";
import { OPEN_STATUSES } from "@/lib/jobs";
import { JobForm } from "@/components/JobForm";
import { JobTimeline, type TimelineJob } from "@/components/JobTimeline";
import { FadeIn } from "@/components/Motion";
import { ErpInfoCard } from "@/components/ErpInfoCard";
import { ErpChip } from "@/components/ListControls";
import { CustomerSales } from "@/components/CustomerSales";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const c = await prisma.customer.findUnique({ where: { id: (await params).id }, select: { companyName: true } });
  return { title: c?.companyName ?? "Müşteri" };
}

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await isAdminUser();
  const c = await prisma.customer.findUnique({
    where: { id },
    include: {
      createdBy: { select: { name: true } },
      updatedBy: { select: { name: true } },
      jobs: { orderBy: [{ date: "desc" }, { createdAt: "desc" }], include: { createdBy: { select: { name: true } }, updatedBy: { select: { name: true } } } },
    },
  });
  if (!c) notFound();

  const jobs: TimelineJob[] = c.jobs.map((j) => ({
    id: j.id,
    date: isoDay(j.date),
    product: j.product,
    quantity: j.quantity,
    amount: j.amount?.toString() ?? null,
    status: j.status,
    note: j.note,
    createdBy: j.createdBy?.name ?? null,
    updatedBy: j.updatedBy?.name ?? null,
    updatedAt: j.updatedAt.toISOString(),
  }));
  const active = c.jobs.filter((j) => j.status !== "IPTAL");
  const total = active.reduce((a, j) => a + Number(j.amount ?? 0), 0);
  const delivered = c.jobs.filter((j) => j.status === "TESLIM_EDILDI").reduce((a, j) => a + Number(j.amount ?? 0), 0);
  const open = c.jobs.filter((j) => OPEN_STATUSES.includes(j.status)).length;

  return (
    <>
      <Link href="/musteriler" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft className="h-4 w-4" /> Müşteriler</Link>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <FadeIn className="space-y-4">
          <div className="card p-5">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">{c.companyName} {c.erpKey && <ErpChip />}</h1>
                <p className="text-sm text-zinc-500">{c.contactName ?? "Yetkili belirtilmemiş"}</p>
              </div>
              {admin ? <Link href={`/musteriler/${c.id}/duzenle`} className="btn-secondary px-2.5" aria-label="Düzenle"><Pencil className="h-4 w-4" /></Link> : <ChatHint />}
            </div>
            {c.isSample && <p className="mb-3 rounded-xl bg-yellow-50 px-3 py-2 text-xs text-yellow-800 dark:bg-yellow-500/10 dark:text-yellow-300">Bu bir ÖRNEK (sahte) kayıttır, temizleme betiğiyle silinir.</p>}
            <dl className="space-y-3 text-sm">
              {c.city && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-zinc-400" />{c.city}</div>}
              {c.phones.map((p) => (
                <a key={p} href={`tel:${p.replace(/[^+\d]/g, "")}`} className="flex items-center gap-2 hover:text-brand-600"><Phone className="h-4 w-4 text-zinc-400" />{p}</a>
              ))}
              {c.emails.map((e) => (
                <a key={e} href={`mailto:${e}`} className="flex items-center gap-2 break-all hover:text-brand-600"><Mail className="h-4 w-4 shrink-0 text-zinc-400" />{e}</a>
              ))}
              {c.source && (
                <div>
                  <dt className="label mt-4">Nereden tanıyoruz</dt>
                  <dd className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-brand-500" />{c.source}</dd>
                </div>
              )}
              {c.notes && (
                <div>
                  <dt className="label mt-4">Hakkında</dt>
                  <dd className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">{c.notes}</dd>
                </div>
              )}
            </dl>
            <p className="mt-5 border-t border-zinc-100 pt-3 text-[11px] leading-relaxed text-zinc-400 dark:border-zinc-800">
              Oluşturan: {c.createdBy?.name ?? "—"} · {fmtDateTime(c.createdAt)}<br />
              Son güncelleyen: {c.updatedBy?.name ?? "—"} · {fmtDateTime(c.updatedAt)}
            </p>
          </div>
          <div className="card divide-y divide-zinc-100 px-5 dark:divide-zinc-800">
            {[
              ["Toplam iş tutarı (iptal hariç)", fmtTRY(total)],
              ["Teslim edilen", fmtTRY(delivered)],
              ["Açık iş", String(open)],
            ].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="text-zinc-500">{l}</span>
                <span className="font-semibold tabular-nums">{v}</span>
              </div>
            ))}
          </div>
          <ErpInfoCard r={c} />
        </FadeIn>

        <FadeIn delay={0.08} className="space-y-5">
          <CustomerSales customerId={c.id} />
          {admin && (
          <div className="card p-5">
            <h2 className="mb-4 font-semibold">Yeni iş ekle</h2>
            <JobForm customerId={c.id} />
          </div>
          )}
          <div className="card p-5">
            <h2 className="mb-4 font-semibold">İş geçmişi <span className="text-sm font-normal text-zinc-500">({c.jobs.length})</span></h2>
            <JobTimeline customerId={c.id} jobs={jobs} canEdit={admin} />
          </div>
        </FadeIn>
      </div>
    </>
  );
}
