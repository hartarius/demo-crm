"use client";

import { useActionState } from "react";
import { changePassword, type PwState } from "./actions";

export function PasswordForm({ demo = false }: { demo?: boolean }) {
  const [state, action, pending] = useActionState<PwState, FormData>(changePassword, {});
  return (
    <form action={action} className="space-y-3">
      <input name="current" type="password" required placeholder="Mevcut şifre" className="input" autoComplete="current-password" disabled={demo} />
      <input name="next" type="password" required placeholder="Yeni şifre (en az 10 karakter, harf + rakam)" className="input" autoComplete="new-password" disabled={demo} />
      <input name="again" type="password" required placeholder="Yeni şifre (tekrar)" className="input" autoComplete="new-password" disabled={demo} />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-emerald-600">{state.ok}</p>}
      <span className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending || demo}>Şifreyi güncelle</button>
        {demo && <span className="text-xs text-zinc-400">Demo modunda kapalı</span>}
      </span>
    </form>
  );
}
