import Link from "next/link";
import { notFound } from "next/navigation";
import { Bot, ChevronLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { prisma } from "@/lib/db";
import { requireChatAdmin } from "@/lib/chat-admin";
import { fmtDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Bot sohbeti" };
export const dynamic = "force-dynamic";

export default async function BotChatThreadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireChatAdmin();
  const { id } = await params;
  const conv = await prisma.chatConversation.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!conv) notFound();

  return (
    <>
      <Link href="/yonetim/sohbetler" className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-brand-600"><ChevronLeft className="h-4 w-4" /> Bot sohbetleri</Link>
      <PageHeader title={conv.user.name} subtitle={`${conv.user.email} · ${conv.messages.length} mesaj · salt okunur`} />
      <div className="card mx-auto max-w-3xl space-y-3 p-4 sm:p-6">
        {conv.messages.length === 0 && <p className="text-sm text-zinc-500">Bu sohbette mesaj yok.</p>}
        {conv.messages.map((m) =>
          m.role === "bot" ? (
            <div key={m.id} className="flex items-end gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white"><Bot className="h-4 w-4" /></span>
              <div className="max-w-[85%]">
                {m.text && (
                  <div className="prose prose-sm prose-zinc max-w-none break-words rounded-2xl rounded-bl-md bg-zinc-100 px-3 py-2 dark:prose-invert dark:bg-zinc-800 prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0 prose-a:text-brand-600 dark:prose-a:text-brand-400 prose-table:text-xs">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                  </div>
                )}
                <div className="mt-0.5 text-[11px] text-zinc-400">Satış Asistanı · {fmtDateTime(m.createdAt)}</div>
              </div>
            </div>
          ) : (
            <div key={m.id} className="flex flex-col items-end">
              <div className="max-w-[85%] space-y-1.5">
                {m.text && (
                  <div className="whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-gradient-to-br from-brand-500 to-brand-600 px-3 py-2 text-sm text-white">{m.text}</div>
                )}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                {fmtDateTime(m.createdAt)}{m.page ? ` · ${m.page}` : ""}
              </div>
            </div>
          ),
        )}
      </div>
    </>
  );
}
