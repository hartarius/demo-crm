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

/** ERP'den (muhasebe yazılımı) gelen (salt okunur) cari bilgileri */
export function ErpInfoCard({ r, title = "ERP Bilgileri" }: { r: ErpFields; title?: string }) {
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
      {r.erpMissingSince && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">{fmtDateTime(r.erpMissingSince)} tarihli aktarımda bu kayıt ERP raporunda yoktu (silinmiş ya da adı değişmiş olabilir). Kayıt silinmedi.</p>}
      <InfoList
        items={[
          ["Cari kodu", r.erpCode],
          ["ERP unvanı", r.erpName],
          ["Sınıf 1", r.erpClass1],
          ["Sınıf 2", r.erpClass2],
          ["Para birimi", r.erpCurrency],
          ["Borç", m(r.erpDebit)],
          ["Alacak", m(r.erpCredit)],
          ["Çek / senet", m(r.erpCheque)],
          ["Vadesi geçen bakiye", overdue ? <span className="text-red-600 dark:text-red-400">{m(r.erpOverdueBalance)}</span> : m(r.erpOverdueBalance)],
          ["Vadesi geçen gün", r.erpOverdueDays ? `${r.erpOverdueDays} gün` : null],
          ["Vade (gün)", r.erpDueDays ? String(r.erpDueDays) : null],
          ["Ciro", m(r.erpTurnover)],
          ["Son tahsilat", r.erpLastCollection ? fmtDateShort(r.erpLastCollection) : null],
          ["Sabit iskonto", r.erpFixedDiscount && Number(r.erpFixedDiscount) ? `%${r.erpFixedDiscount.toString()}` : null],
          ["Fiyat listesi", r.erpPriceList],
          ["Yetkili", r.erpContact],
          ["Telefon", [r.erpPhone, r.erpPhone2].filter(Boolean).join(" · ") || null],
          ["E-posta", r.erpEmail],
          ["Diğer iletişim", r.erpOtherContact],
          ["Vergi dairesi", r.erpTaxOffice],
          ["Vergi no / TCKN", r.erpTaxNo],
          ["Adres", r.erpAddress],
          ["ERP notu", r.erpNotes ? <span className="whitespace-pre-wrap font-normal">{r.erpNotes}</span> : null],
          ["ERP kayıt tarihi", r.erpRegisteredAt ? fmtDateShort(r.erpRegisteredAt) : null],
        ]}
      />
      <p className="mt-3 border-t border-zinc-100 pt-2 text-[11px] text-zinc-400 dark:border-zinc-800">Son ERP aktarımı: {fmtDateTime(r.erpSyncedAt)} · bu alanlar elle değiştirilmez, aktarımda yenilenir (demo verisi).</p>
    </div>
  );
}
