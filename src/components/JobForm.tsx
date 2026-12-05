"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2, Plus, Save } from "lucide-react";
import { saveJob, type FormState } from "@/app/(app)/customers/actions";
import { JOB_STATUSES, PRODUCT_SUGGESTIONS } from "@/lib/jobs";

export type JobValues = {
  id: string;
  date: string; // YYYY-MM-DD
  product: string;
  quantity: number;
  amount: string | null;
  status: (typeof JOB_STATUSES)[number]["value"];
  note: string | null;
};

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

export function JobForm({ customerId, initial, onDone }: { customerId: string; initial?: JobValues; onDone?: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveJob, {});
  const formRef = useRef<HTMLFormElement>(null);
  const fe = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.ok) {
      if (!initial) formRef.current?.reset();
      onDone?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const amountDefault = initial?.amount ? Number(initial.amount).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : "";

  return (
    <form ref={formRef} action={action} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
      <input type="hidden" name="customerId" value={customerId} />
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div className="col-span-1 sm:col-span-2">
        <label className="label">Date</label>
        <input type="date" name="date" required defaultValue={initial?.date ?? today()} className="input" />
        {fe.date && <p className="mt-1 text-xs text-red-600">{fe.date}</p>}
      </div>
      <div className="col-span-1 sm:col-span-2">
        <label className="label">Status</label>
        <select name="status" defaultValue={initial?.status ?? "TEKLIF"} className="input">
          {JOB_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      <div className="col-span-2 sm:col-span-2">
        <label className="label">Product / service</label>
        <input name="product" required list="product-list" defaultValue={initial?.product} className="input" placeholder="Roof rack system, carrier…" />
        <datalist id="product-list">{PRODUCT_SUGGESTIONS.map((p) => <option key={p} value={p} />)}</datalist>
        {fe.product && <p className="mt-1 text-xs text-red-600">{fe.product}</p>}
      </div>
      <div className="col-span-1 sm:col-span-1">
        <label className="label">Qty</label>
        <input type="number" name="quantity" min={1} defaultValue={initial?.quantity ?? 1} className="input" inputMode="numeric" />
        {fe.quantity && <p className="mt-1 text-xs text-red-600">{fe.quantity}</p>}
      </div>
      <div className="col-span-1 sm:col-span-2">
        <label className="label">Amount (₺)</label>
        <input name="amount" defaultValue={amountDefault} className="input" placeholder="12,500.00" inputMode="decimal" />
        {fe.amount && <p className="mt-1 text-xs text-red-600">{fe.amount}</p>}
      </div>
      <div className="col-span-2 sm:col-span-3">
        <label className="label">Note</label>
        <input name="note" defaultValue={initial?.note ?? ""} className="input" placeholder="Optional" />
      </div>
      {state.error && <p className="col-span-2 text-sm text-red-600 sm:col-span-6">{state.error}</p>}
      <div className="col-span-2 flex justify-end gap-2 sm:col-span-6">
        {initial && onDone && <button type="button" onClick={onDone} className="btn-ghost">Cancel</button>}
        <button className="btn-primary" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : initial ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {initial ? "Update" : "Add job"}
        </button>
      </div>
    </form>
  );
}
