import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";
import { deleteCustomer } from "../../actions";
import { ConfirmButton } from "@/components/ConfirmButton";

export const metadata = { title: "Edit customer" };

export default async function EditCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c, user] = await Promise.all([prisma.customer.findUnique({ where: { id } }), requireAdmin()]);
  if (!c) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/customers/${c.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft className="h-4 w-4" /> {c.companyName}</Link>
      <PageHeader title="Edit customer" />
      <CustomerForm initial={c} />
      {user?.role === "ADMIN" && (
        <form action={deleteCustomer} className="mt-6 flex items-center justify-between rounded-2xl border border-red-200 p-4 dark:border-red-900">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Permanently delete this customer and all its jobs.</p>
          <input type="hidden" name="id" value={c.id} />
          <ConfirmButton className="btn-danger" message="This customer and all its jobs will be deleted. Are you sure?">Delete</ConfirmButton>
        </form>
      )}
    </div>
  );
}
