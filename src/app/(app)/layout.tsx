import { requireUser } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";
import { ChatBubble } from "@/components/ChatBubble";
import { PresenceHeartbeat } from "@/components/PresenceHeartbeat";
import { logoutAction } from "../giris/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen">
      <Sidebar user={user} logout={logoutAction} />
      <main className="px-4 pb-36 pt-6 sm:px-6 lg:ml-64 lg:px-10 lg:pb-24 lg:pt-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
      <ChatBubble user={{ id: user.id, name: user.name }} />
      <PresenceHeartbeat />
    </div>
  );
}
