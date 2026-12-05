import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { FadeIn } from "@/components/Motion";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Giriş" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-blue-500/10 blur-3xl" />
      <FadeIn className="card relative w-full max-w-sm p-7">
        <Logo className="mb-6" />
        <h1 className="mb-1 text-xl font-semibold">Hoş geldiniz</h1>
        <p className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">Şirket hesabınızla giriş yapın.</p>
        <LoginForm />
        <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-center text-xs leading-relaxed text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200">
          <span className="font-semibold">Herkese açık demo</span>
          <span className="mx-1">—</span>
          E-posta: <code className="font-mono">demo@example.com</code> · Şifre: <code className="font-mono">demo1234</code> · Veriler her gece sıfırlanır.
        </div>
      </FadeIn>
    </main>
  );
}
