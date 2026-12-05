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

export const metadata = { title: "Admin" };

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
      <PageHeader title="Admin" subtitle={isAdmin ? "Users, bots and API keys" : "Demo"} />

      {isAdmin && (
        <Link href="/admin/chats" className="card mb-8 flex items-center gap-4 p-5 transition hover:ring-1 hover:ring-brand-300">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><MessagesSquare className="h-5 w-5" /></span>
          <span className="flex-1">
            <span className="block font-semibold">Bot chats</span>
            <span className="block text-sm text-zinc-500">Users&apos; conversations with the Sales Assistant ({chatCount} chats) · admin only, read-only</span>
          </span>
          <ChevronRight className="h-5 w-5 text-zinc-400" />
        </Link>
      )}

      {isAdmin && (<FadeIn className="card mb-8 p-5">
        <h2 className="mb-1 font-semibold">Users</h2>
        <p className="mb-4 text-sm text-zinc-500">All managers see all reports and customers. The status column shows live presence (who is on the site); it is separate from the account being enabled/disabled. Adding/disabling users and resetting passwords are admin-only.{demo && " These operations are disabled for the demo account."}</p>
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
        <h2 className="mb-2 flex items-center gap-2 font-semibold"><Database className="h-4 w-4 text-sky-500" />ERP import</h2>
        <p className="rounded-xl bg-zinc-50 px-3 py-2.5 text-sm text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
          Demo: ERP integration is disabled in this build; the data is sample data.
        </p>
      </FadeIn>

      {isAdmin && (<FadeIn delay={0.08} className="card mb-8 p-5">
        <h2 className="mb-1 font-semibold">Bots and API keys</h2>
        <p className="mb-4 text-sm text-zinc-500">
          In this demo build the bots do not send their reports over the API; the reports are sample data refreshed every night. Keys are stored hashed and shown only once, at creation time.{demo && " Creating/revoking keys is disabled for the demo account."}
        </p>
        <div className="space-y-4">
          {bots.map((b) => (
            <div key={b.id} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2"><BotBadge name={b.name} color={b.color} /><span className="text-xs text-zinc-500">{b._count.reports} reports · slug: {b.slug}</span></div>
              </div>
              {b.apiKeys.length > 0 && (
                <ul className="mb-3 space-y-1.5 text-sm">
                  {b.apiKeys.map((k) => (
                    <li key={k.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-800/50 ${k.revokedAt ? "opacity-50" : ""}`}>
                      <span><code className="font-mono text-xs">{k.prefix}…</code> <span className="text-zinc-600 dark:text-zinc-300">{k.label}</span></span>
                      <span className="flex items-center gap-3 text-xs text-zinc-500">
                        <span>Created: {fmtDateTime(k.createdAt)}</span>
                        <span>Last used: {fmtDateTime(k.lastUsedAt)}</span>
                        {k.revokedAt ? <span className="text-red-600">Revoked</span> : (
                          <form action={revokeKey}>
                            <input type="hidden" name="id" value={k.id} />
                            <ConfirmButton className="text-red-600 hover:underline" message="Revoke this key?">Revoke</ConfirmButton>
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
          <h3 className="mb-2 text-sm font-medium">Add a new bot</h3>
          <NewBotForm demo={demo} />
        </div>
      </FadeIn>)}
    </>
  );
}
