import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { FadeIn } from "@/components/Motion";
import { DealerForm } from "@/components/dealers/DealerForm";

export const metadata = { title: "Yeni bayi" };

export default async function NewDealer() {
  await requireAdmin();
  const cities = (await prisma.dealer.findMany({ where: { city: { not: null } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } })).map((c) => c.city!);
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/bayiler" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft className="h-4 w-4" /> Bayiler</Link>
      <PageHeader title="Yeni bayi" />
      <FadeIn><DealerForm cities={cities} /></FadeIn>
    </div>
  );
}
