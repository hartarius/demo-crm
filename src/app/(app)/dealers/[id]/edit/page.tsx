import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { FadeIn } from "@/components/Motion";
import { ConfirmButton } from "@/components/ConfirmButton";
import { DealerForm } from "@/components/dealers/DealerForm";
import { deleteDealer } from "../../actions";

export const metadata = { title: "Edit dealer" };

export default async function EditDealer({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [d, cityRows] = await Promise.all([
    prisma.dealer.findUnique({ where: { id }, include: { customer: { select: { id: true, companyName: true, erpName: true } } } }),
    prisma.dealer.findMany({ where: { city: { not: null } }, distinct: ["city"], select: { city: true }, orderBy: { city: "asc" } }),
  ]);
  if (!d) notFound();
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/dealers" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft className="h-4 w-4" /> Dealers</Link>
      <PageHeader title="Edit dealer" subtitle={d.name} />
      <FadeIn>
        <DealerForm
          cities={cityRows.map((c) => c.city!)}
          initial={{ ...d, customer: d.customer ? { id: d.customer.id, name: d.customer.erpName || d.customer.companyName } : null }}
        />
      </FadeIn>
      <form action={deleteDealer} className="mt-6 flex items-center justify-between rounded-2xl border border-red-200 p-4 dark:border-red-900">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Permanently remove this dealer from the list (the linked customer is not deleted).</p>
        <input type="hidden" name="id" value={d.id} />
        <ConfirmButton className="btn-danger" message="This dealer will be deleted. Are you sure?">Delete</ConfirmButton>
      </form>
    </div>
  );
}
