"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { ChatHint } from "./ChatHint";
import type { NoteState } from "@/app/(app)/tedarikciler/actions";

export function NotesForm({ id, notes, action, placeholder, readOnly = false }: { id: string; notes: string | null; action: (p: NoteState, f: FormData) => Promise<NoteState>; placeholder?: string; readOnly?: boolean }) {
  const [state, formAction, pending] = useActionState<NoteState, FormData>(action, {});
  if (readOnly) return (
    <div className="space-y-2">
      <p className="whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-300">{notes || "—"}</p>
      <ChatHint />
    </div>
  );
  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <textarea name="notes" defaultValue={notes ?? ""} rows={4} className="input" placeholder={placeholder ?? "Notlar (yalnızca CRM'de, ERP aktarımı değiştirmez)"} />
      <div className="flex items-center gap-3">
        <button className="btn-secondary" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Kaydet</button>
        {state.ok && <span className="text-sm text-emerald-600">{state.ok}</span>}
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
