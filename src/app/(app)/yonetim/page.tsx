import Link from "next/link";
import { ChevronRight, Database, MessagesSquare } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { isDemoUser } from "@/lib/demo";
import { revokeKey } from "./actions";
import { NewBotForm, NewKeyForm, NewUserForm } from "./forms";
import { UsersPresenceTable } from "@/components/UsersPresenceTable";
import { BotBadge, PageHeader } from "@/components/ui";
import { FadeIn } from "@/components/Motion";
import { ConfirmButton } from "@/components/ConfirmButton";
import { fmtDateTime } from "@/lib/format";

export const metadata = { title: "Yönetim" };

export default async function AdminPage() {
  const me = await requireAdmin();
  const isAdmin = me.role === "ADMIN";
  const demo = isDemoUser(me);
  const chatCount = isAdmin ? await prisma.chatConversation.count({ where: { messages: { some: {} } } }) : 0;
  const [users, bots] = await Promise.all([
    isAdmin ? prisma.user.findMany({ orderBy: [{ role: "asc" }, { createdAt: "asc" }] }) : Promise.resolve([]),
    isAdmin ? prisma.bot.findMany({ orderBy: { createdAt: "asc" }, include: { apiKeys: { orderBy: { createdAt: "desc" } }, _count: { select: { reports: true } } } }) : Promise.resolve([]),
  ]);

  return (
    <>
      <PageHeader title="Yönetim" subtitle={isAdmin ? "Kullanıcılar, botlar ve API anahtarları" : "Demo"} />

      {isAdmin && (
        <Link href="/yonetim/sohbetler" className="card mb-8 flex items-center gap-4 p-5 transition hover:ring-1 hover:ring-brand-300">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><MessagesSquare className="h-5 w-5" /></span>
          <span className="flex-1">
            <span className="block font-semibold">Bot sohbetleri</span>
            <span className="block text-sm text-zinc-500">Kullanıcıların Satış Asistanı yazışmaları ({chatCount} sohbet) · yalnızca admin, salt okunur</span>
          </span>
          <ChevronRight className="h-5 w-5 text-zinc-400" />
        </Link>
      )}

      {isAdmin && (<FadeIn className="card mb-8 p-5">
        <h2 className="mb-1 font-semibold">Kullanıcılar</h2>
        <p className="mb-4 text-sm text-zinc-500">Tüm yöneticiler tüm raporları ve müşterileri görür. Durum sütunu canlı varlığı gösterir (kim sitede). Hesap açık/kapalı ayrıdır. Kullanıcı ekleme/kapatma ve şifre sıfırlama yalnızca admindedir.{demo && " Demo hesabında bu işlemler kapalıdır."}</p>
        <NewUserForm demo={demo} />
        <UsersPresenceTable
          demo={demo}
          initialUsers={users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            active: u.active,
            lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
            lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
            isMe: u.id === me.id,
          }))}
        />
      </FadeIn>)}

      <FadeIn delay={0.04} className="card mb-8 p-5" id="erp">
        <h2 className="mb-2 flex items-center gap-2 font-semibold"><Database className="h-4 w-4 text-sky-500" />ERP aktarımı</h2>
        <p className="rounded-xl bg-zinc-50 px-3 py-2.5 text-sm text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
          Demo: ERP entegrasyonu bu sürümde kapalı; veriler örnek verilerdir.
        </p>
      </FadeIn>

      {isAdmin && (<FadeIn delay={0.08} className="card mb-8 p-5">
        <h2 className="mb-1 font-semibold">Botlar ve API anahtarları</h2>
        <p className="mb-4 text-sm text-zinc-500">
          Bu demo sürümünde botlar raporlarını API ile göndermez; raporlar her gece yenilenen örnek verilerdir. Anahtarlar özetlenmiş (hash) saklanır ve yalnızca oluşturulduğu anda bir kez gösterilir.{demo && " Demo hesabında anahtar oluşturma/iptal kapalıdır."}
        </p>
        <div className="space-y-4">
          {bots.map((b) => (
            <div key={b.id} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2"><BotBadge name={b.name} color={b.color} /><span className="text-xs text-zinc-500">{b._count.reports} rapor · slug: {b.slug}</span></div>
              </div>
              {b.apiKeys.length > 0 && (
                <ul className="mb-3 space-y-1.5 text-sm">
                  {b.apiKeys.map((k) => (
                    <li key={k.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-800/50 ${k.revokedAt ? "opacity-50" : ""}`}>
                      <span><code className="font-mono text-xs">{k.prefix}…</code> <span className="text-zinc-600 dark:text-zinc-300">{k.label}</span></span>
                      <span className="flex items-center gap-3 text-xs text-zinc-500">
                        <span>Oluşturma: {fmtDateTime(k.createdAt)}</span>
                        <span>Son kullanım: {fmtDateTime(k.lastUsedAt)}</span>
                        {k.revokedAt ? <span className="text-red-600">İptal edildi</span> : (
                          <form action={revokeKey}>
                            <input type="hidden" name="id" value={k.id} />
                            <ConfirmButton className="text-red-600 hover:underline" message="Anahtar iptal edilsin mi?">İptal et</ConfirmButton>
                          </form>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <NewKeyForm botId={b.id} demo={demo} />
            </div>
          ))}
        </div>
        <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <h3 className="mb-2 text-sm font-medium">Yeni bot ekle</h3>
          <NewBotForm demo={demo} />
        </div>
      </FadeIn>)}
    </>
  );
}
