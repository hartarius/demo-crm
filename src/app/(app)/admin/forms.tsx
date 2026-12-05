"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound, Loader2, Plus, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import { createBot, createKey, createUser, resetPassword, type AdminState } from "./actions";

function Secret({ state }: { state: AdminState }) {
  const [copied, setCopied] = useState(false);
  if (!state.ok && !state.error) return null;
  return (
    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={`mt-3 rounded-xl px-3 py-2 text-sm ${state.error ? "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300" : "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"}`}>
      {state.error ?? state.ok}
      {state.secret && (
        <div className="mt-2 flex items-center gap-2">
          <code data-testid="secret" className="flex-1 break-all rounded-lg bg-white px-2 py-1 font-mono text-xs text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">{state.secret}</code>
          <button type="button" className="btn-secondary px-2 py-1" onClick={() => { navigator.clipboard?.writeText(state.secret!); setCopied(true); }}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      )}
    </motion.div>
  );
}

function DemoHint() {
  return <span className="text-xs text-zinc-400">Disabled in demo mode</span>;
}

export function NewUserForm({ demo = false }: { demo?: boolean }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(createUser, {});
  return (
    <form action={action}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_140px_minmax(0,1fr)_auto]">
        <input name="name" required placeholder="Full name" className="input" disabled={demo} />
        <input name="email" type="email" required placeholder="Email" className="input" disabled={demo} />
        <select name="role" className="input" defaultValue="MANAGER" disabled={demo}>
          <option value="MANAGER">Manager</option>
          <option value="ADMIN">Admin</option>
        </select>
        <input name="password" type="text" placeholder="Password (empty = auto)" className="input" autoComplete="off" disabled={demo} />
        <span className="flex items-center gap-2">
          <button className="btn-primary" disabled={pending || demo}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add</button>
          {demo && <DemoHint />}
        </span>
      </div>
      <Secret state={state} />
    </form>
  );
}

export function ResetPasswordButton({ id, demo = false }: { id: string; demo?: boolean }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(resetPassword, {});
  return (
    <form action={action} onSubmit={(e) => { if (!demo && !confirm("Create a new temporary password? The user's sessions will be closed.")) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button className="btn-ghost px-2 text-xs" disabled={pending || demo} title={demo ? "Disabled in demo mode" : undefined}><RotateCcw className="h-3.5 w-3.5" /> Reset password</button>
      {demo && <DemoHint />}
      <Secret state={state} />
    </form>
  );
}

export function NewKeyForm({ botId, demo = false }: { botId: string; demo?: boolean }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(createKey, {});
  return (
    <form action={action}>
      <input type="hidden" name="botId" value={botId} />
      <div className="flex gap-2">
        <input name="label" placeholder="Key label (e.g. Daily job)" className="input" disabled={demo} />
        <span className="flex shrink-0 items-center gap-2">
          <button className="btn-secondary" disabled={pending || demo}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Create key</button>
          {demo && <DemoHint />}
        </span>
      </div>
      <Secret state={state} />
    </form>
  );
}

export function NewBotForm({ demo = false }: { demo?: boolean }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(createBot, {});
  return (
    <form action={action}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_1.5fr_70px_auto]">
        <input name="name" required placeholder="Bot name" className="input" disabled={demo} />
        <input name="description" placeholder="Description" className="input" disabled={demo} />
        <input name="color" type="color" defaultValue="#0891b2" className="input h-10 p-1" aria-label="Color" disabled={demo} />
        <span className="flex items-center gap-2">
          <button className="btn-secondary" disabled={pending || demo}><Plus className="h-4 w-4" /> Add bot</button>
          {demo && <DemoHint />}
        </span>
      </div>
      <Secret state={state} />
    </form>
  );
}
