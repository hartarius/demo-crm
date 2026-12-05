import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CustomerForm } from "@/components/CustomerForm";
import { PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "New customer" };

export default async function NewCustomer() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/customers" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"><ArrowLeft className="h-4 w-4" /> Customers</Link>
      <PageHeader title="New customer" subtitle="Only the company name is required — fill in the rest later." />
      <CustomerForm />
    </div>
  );
}
