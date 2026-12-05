import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireChatAdmin } from "@/lib/chat-admin";
import { fmtDateTime } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/ui";
import { FadeIn } from "@/components/Motion";

export const metadata = { title: "Bot sohbetleri" };
export const dynamic = "force-dynamic";

export default async function BotChatsPage() {
  await requireChatAdmin();
  const convs = await prisma.chatConversation.findMany({
    include: {
      user: { select: { name: true, email: true, role: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { messages: true } },
    },
  });
  const rows = convs
    .filter((c) => c._count.messages > 0)
    .map((c) => ({ ...c, last: c.messages[0] }))
    .sort((a, b) => b.last.createdAt.getTime() - a.last.createdAt.getTime());

  return (
    <>
      <Link href="/yonetim" className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-brand-600"><ChevronLeft className="h-4 w-4" /> Yönetim</Link>
      <PageHeader title="Bot sohbetleri" subtitle="Kullanıcıların Satış Asistanı ile yazışmaları · yalnızca admin görür, salt okunur" />
      {rows.length === 0 ? (
        <EmptyState title="Henüz sohbet yok" text="Kullanıcılar sağ alttaki Satış Asistanı baloncuğundan yazdıkça burada listelenir." />
      ) : (
        <FadeIn className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-zinc-500">
              <tr><th className="px-4 py-3">Kullanıcı</th><th className="pr-3">Son mesaj</th><th className="pr-3 text-right">Mesaj</th><th className="pr-4">Son mesaj önizleme</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                  <td className="px-4 py-3">
                    <Link href={`/yonetim/sohbetler/${c.id}`} className="font-medium hover:text-brand-600">{c.user.name}</Link>
                    <div className="text-xs text-zinc-500">{c.user.email}</div>
                  </td>
                  <td className="whitespace-nowrap pr-3 text-xs text-zinc-500">{fmtDateTime(c.last.createdAt)}</td>
                  <td className="pr-3 text-right tabular-nums">{c._count.messages}</td>
                  <td className="max-w-md pr-4">
                    <Link href={`/yonetim/sohbetler/${c.id}`} className="line-clamp-2 text-zinc-600 hover:text-brand-600 dark:text-zinc-400">
                      <span className="mr-1 text-xs font-medium text-zinc-400">{c.last.role === "bot" ? "Satış Asistanı:" : "Kullanıcı:"}</span>
                      {c.last.text.slice(0, 200)}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </FadeIn>
      )}
    </>
  );
}
