"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveCustomer, type FormState } from "@/app/(app)/customers/actions";

export type CustomerFormValues = {
  id?: string;
  companyName?: string;
  contactName?: string | null;
  phones?: string[];
  emails?: string[];
  city?: string | null;
  source?: string | null;
  notes?: string | null;
};

const SOURCES = ["Website", "Phone", "Trade fair", "Referral", "Dealer", "Public tender", "Social media", "Former customer", "Field visit"];

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{msg}</p> : null;
}

export function CustomerForm({ initial = {} }: { initial?: CustomerFormValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCustomer, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="card grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="sm:col-span-2">
        <label className="label" htmlFor="companyName">Company name *</label>
        <input id="companyName" name="companyName" required autoFocus defaultValue={initial.companyName} className="input text-base" placeholder="E.g. Sample Logistics Ltd." />
        <Err msg={fe.companyName} />
      </div>
      <div>
        <label className="label" htmlFor="contactName">Contact person</label>
        <input id="contactName" name="contactName" defaultValue={initial.contactName ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="city">City</label>
        <input id="city" name="city" defaultValue={initial.city ?? ""} className="input" placeholder="Ankara" />
      </div>
      <div>
        <label className="label" htmlFor="phones">Phone(s)</label>
        <textarea id="phones" name="phones" rows={2} defaultValue={(initial.phones ?? []).join("\n")} className="input" placeholder={"0555 000 00 00\n0212 000 00 00"} inputMode="tel" />
        <p className="mt-1 text-xs text-zinc-400">One number per line (or separate with commas)</p>
        <Err msg={fe.phones} />
      </div>
      <div>
        <label className="label" htmlFor="emails">Email(s)</label>
        <textarea id="emails" name="emails" rows={2} defaultValue={(initial.emails ?? []).join("\n")} className="input" placeholder="purchasing@example.com" inputMode="email" />
        <p className="mt-1 text-xs text-zinc-400">One address per line</p>
        <Err msg={fe.emails} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="source">How do we know them?</label>
        <input id="source" name="source" list="source-list" defaultValue={initial.source ?? ""} className="input" placeholder="Trade fair, referral, website…" />
        <datalist id="source-list">{SOURCES.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="notes">Notes</label>
        <textarea id="notes" name="notes" rows={4} defaultValue={initial.notes ?? ""} className="input" placeholder="What we should know about this customer…" />
      </div>
      {state.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300 sm:col-span-2">{state.error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
      </div>
    </form>
  );
}
