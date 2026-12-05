import { requireUser } from "@/lib/auth";
import { isDemoUser } from "@/lib/demo";
import { PageHeader } from "@/components/ui";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "Hesabım" };

export default async function AccountPage() {
  const u = await requireUser();
  const demo = isDemoUser(u);
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Hesabım" subtitle={`${u.name} · ${u.email} · ${u.role === "ADMIN" ? "Admin" : "Yönetici"}`} />
      <div className="card p-5">
        <h2 className="mb-4 font-semibold">Şifre değiştir</h2>
        <PasswordForm demo={demo} />
      </div>
      {demo && (
        <p className="mt-4 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-xs leading-relaxed text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200">
          Demo hesabında şifre değiştirme kapalıdır. Veriler her gece sıfırlanır.
        </p>
      )}
    </div>
  );
}
