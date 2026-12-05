import { Database } from "lucide-react";
import { fmtDateShort, fmtDateTime } from "@/lib/format";
import { fmtMoney } from "@/lib/erp-view";
import { InfoList, MissingChip } from "./ListControls";

type Dec = { toString(): string } | null;
export type ErpFields = {
  erpKey: string | null; erpCode: string | null; erpName: string | null; erpPhone: string | null; erpPhone2: string | null; erpEmail: string | null;
  erpClass1: string | null; erpClass2: string | null; erpCurrency: string | null; erpDebit: Dec; erpCredit: Dec; erpCheque: Dec; erpFixedDiscount: Dec;
  erpLastCollection: Date | null; erpAddress: string | null; erpOtherContact: string | null; erpTaxOffice: string | null; erpTaxNo: string | null;
  erpTurnover: Dec; erpRegisteredAt: Date | null; erpNotes: string | null; erpDueDays: number | null; erpOverdueDays: number | null;
  erpOverdueBalance: Dec; erpContact: string | null; erpPriceList: string | null; erpSyncedAt: Date | null; erpMissingSince: Date | null;
};

/** (Read-only) ledger info imported from the ERP (accounting software) */
export function ErpInfoCard({ r, title = "ERP details" }: { r: ErpFields; title?: string }) {
  if (!r.erpKey) return null;
  const cur = r.erpCurrency ?? "TL";
  const m = (v: Dec) => (v === null ? null : fmtMoney(v, cur));
  const overdue = Number(r.erpOverdueBalance ?? 0) > 0;
  return (
    <div className="card p-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><Database className="h-4 w-4 text-sky-500" />{title}</h2>
        {r.erpMissingSince ? <MissingChip /> : <span className="text-[11px] text-zinc-400">ERP</span>}
      </div>
      {r.erpMissingSince && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">This record was missing from the ERP report imported on {fmtDateTime(r.erpMissingSince)} (it may have been deleted or renamed). The record was kept.</p>}
      <InfoList
        items={[
          ["Ledger code", r.erpCode],
          ["ERP title", r.erpName],
          ["Class 1", r.erpClass1],
          ["Class 2", r.erpClass2],
          ["Currency", r.erpCurrency],
          ["Debit", m(r.erpDebit)],
          ["Credit", m(r.erpCredit)],
          ["Cheques / bills", m(r.erpCheque)],
          ["Overdue balance", overdue ? <span className="text-red-600 dark:text-red-400">{m(r.erpOverdueBalance)}</span> : m(r.erpOverdueBalance)],
          ["Overdue days", r.erpOverdueDays ? `${r.erpOverdueDays} days` : null],
          ["Due days", r.erpDueDays ? String(r.erpDueDays) : null],
          ["Turnover", m(r.erpTurnover)],
          ["Last collection", r.erpLastCollection ? fmtDateShort(r.erpLastCollection) : null],
          ["Fixed discount", r.erpFixedDiscount && Number(r.erpFixedDiscount) ? `${r.erpFixedDiscount.toString()}%` : null],
          ["Price list", r.erpPriceList],
          ["Contact", r.erpContact],
          ["Phone", [r.erpPhone, r.erpPhone2].filter(Boolean).join(" · ") || null],
          ["Email", r.erpEmail],
          ["Other contact", r.erpOtherContact],
          ["Tax office", r.erpTaxOffice],
          ["Tax no / ID", r.erpTaxNo],
          ["Address", r.erpAddress],
          ["ERP note", r.erpNotes ? <span className="whitespace-pre-wrap font-normal">{r.erpNotes}</span> : null],
          ["ERP registration date", r.erpRegisteredAt ? fmtDateShort(r.erpRegisteredAt) : null],
        ]}
      />
      <p className="mt-3 border-t border-zinc-100 pt-2 text-[11px] text-zinc-400 dark:border-zinc-800">Last ERP import: {fmtDateTime(r.erpSyncedAt)} · these fields are not edited by hand; they are refreshed on import (demo data).</p>
    </div>
  );
}
