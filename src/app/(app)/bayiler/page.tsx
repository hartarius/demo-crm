import Link from "next/link";
import { ChatHint } from "@/components/ChatHint";
import { Download, MapPinned, Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { loadDealers } from "@/lib/dealers";
import { EmptyState, PageHeader } from "@/components/ui";
import { FadeIn } from "@/components/Motion";
import { DealersView } from "@/components/dealers/DealersView";

export const metadata = { title: "Bayiler" };
export const dynamic = "force-dynamic";

export default async function DealersPage() {
  const admin = (await requireUser()).role === "ADMIN";
  const dealers = await loadDealers(prisma);
  const active = dealers.filter((d) => d.active);
  const cities = new Set(active.map((d) => d.city).filter(Boolean)).size;
  const linked = active.filter((d) => d.customer).length;
  return (
    <div>
      <FadeIn>
        <PageHeader
          title="Bayiler"
          subtitle={dealers.length ? `${active.length} aktif bayi · ${cities} il · ${linked} tanesi CRM müşterisine bağlı` : undefined}
          action={
            <div className="flex gap-2">
              {dealers.length > 0 && <a href="/bayiler/excel" className="btn-secondary"><Download className="h-4 w-4" /> Excel</a>}
              {admin ? <Link href="/bayiler/yeni" className="btn-primary"><Plus className="h-4 w-4" /> Yeni bayi</Link> : <ChatHint />}
            </div>
          }
        />
      </FadeIn>
      {dealers.length ? (
        <FadeIn delay={0.05}><DealersView dealers={dealers} canEdit={admin} /></FadeIn>
      ) : (
        <FadeIn delay={0.05}>
          <EmptyState title="Henüz bayi yok" text="Bayileri ekleyin; konumları haritada görünsün." {...(admin ? { href: "/bayiler/yeni", cta: "İlk bayiyi ekle" } : {})} />
          <div className="mt-6 flex justify-center text-zinc-300"><MapPinned className="h-16 w-16" /></div>
        </FadeIn>
      )}
    </div>
  );
}
