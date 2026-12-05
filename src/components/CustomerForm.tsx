"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveCustomer, type FormState } from "@/app/(app)/musteriler/actions";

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

const SOURCES = ["Web sitesi", "Telefon", "Fuar", "Referans", "Bayi", "EKAP ihalesi", "Sosyal medya", "Eski müşteri", "Saha ziyareti"];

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
        <label className="label" htmlFor="companyName">Firma adı *</label>
        <input id="companyName" name="companyName" required autoFocus defaultValue={initial.companyName} className="input text-base" placeholder="Örn. Ege Lojistik A.Ş." />
        <Err msg={fe.companyName} />
      </div>
      <div>
        <label className="label" htmlFor="contactName">Yetkili kişi</label>
        <input id="contactName" name="contactName" defaultValue={initial.contactName ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="city">Şehir</label>
        <input id="city" name="city" defaultValue={initial.city ?? ""} className="input" placeholder="İzmir" />
      </div>
      <div>
        <label className="label" htmlFor="phones">Telefon(lar)</label>
        <textarea id="phones" name="phones" rows={2} defaultValue={(initial.phones ?? []).join("\n")} className="input" placeholder={"0555 000 00 00\n0212 000 00 00"} inputMode="tel" />
        <p className="mt-1 text-xs text-zinc-400">Her satıra bir numara (veya virgülle ayırın)</p>
        <Err msg={fe.phones} />
      </div>
      <div>
        <label className="label" htmlFor="emails">E-posta(lar)</label>
        <textarea id="emails" name="emails" rows={2} defaultValue={(initial.emails ?? []).join("\n")} className="input" placeholder="satinalma@example.com" inputMode="email" />
        <p className="mt-1 text-xs text-zinc-400">Her satıra bir adres</p>
        <Err msg={fe.emails} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="source">Nereden tanıyoruz?</label>
        <input id="source" name="source" list="source-list" defaultValue={initial.source ?? ""} className="input" placeholder="Fuar, referans, web sitesi…" />
        <datalist id="source-list">{SOURCES.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="notes">Hakkında notlar</label>
        <textarea id="notes" name="notes" rows={4} defaultValue={initial.notes ?? ""} className="input" placeholder="Müşteri hakkında bilmemiz gerekenler…" />
      </div>
      {state.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300 sm:col-span-2">{state.error}</p>}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Kaydet
        </button>
      </div>
    </form>
  );
}
