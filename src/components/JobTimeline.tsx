"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Trash2 } from "lucide-react";
import { deleteJob } from "@/app/(app)/musteriler/actions";
import { statusMeta } from "@/lib/jobs";
import { JobForm, type JobValues } from "./JobForm";

export type TimelineJob = JobValues & { createdBy: string | null; updatedBy: string | null; updatedAt: string };

const fmtDay = (d: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(new Date(`${d}T12:00:00+03:00`));
const fmtTRY = (v: string | null) =>
  v === null ? "—" : new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(Number(v));

export function JobTimeline({ customerId, jobs, canEdit = false }: { customerId: string; jobs: TimelineJob[]; canEdit?: boolean }) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!jobs.length) return <p className="py-6 text-center text-sm text-zinc-500">Henüz iş kaydı yok. Yukarıdaki formla ilk işi ekleyin.</p>;
  return (
    <ol className="relative ml-2 border-l-2 border-zinc-200 dark:border-zinc-800">
      <AnimatePresence initial={false}>
        {jobs.map((j, i) => {
          const m = statusMeta(j.status);
          return (
            <motion.li
              key={j.id}
              layout
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0, transition: { delay: i * 0.04 } }}
              exit={{ opacity: 0, height: 0 }}
              className="relative mb-4 pl-6"
            >
              <span className={`absolute -left-[9px] top-4 h-4 w-4 rounded-full border-4 border-white dark:border-zinc-900 ${m.dot}`} />
              <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
                {editing === j.id ? (
                  <JobForm customerId={customerId} initial={j} onDone={() => setEditing(null)} />
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="font-medium">{j.product}</span>
                        <span className={`chip ${m.className}`}>{m.label}</span>
                      </div>
                      <div className="text-sm text-zinc-500">
                        {fmtDay(j.date)} · {j.quantity} adet · <span className="font-medium tabular-nums text-zinc-700 dark:text-zinc-200">{fmtTRY(j.amount)}</span>
                      </div>
                      {j.note && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{j.note}</p>}
                      <p className="mt-2 text-[11px] text-zinc-400">
                        Ekleyen: {j.createdBy ?? "—"}{j.updatedBy && j.updatedBy !== j.createdBy ? ` · Son düzenleyen: ${j.updatedBy}` : ""}
                      </p>
                    </div>
                    {canEdit && <div className="flex gap-1">
                      <button onClick={() => setEditing(j.id)} className="btn-ghost px-2" aria-label="Düzenle"><Pencil className="h-4 w-4" /></button>
                      <form action={deleteJob} onSubmit={(e) => { if (!confirm("Bu iş kaydı silinsin mi?")) e.preventDefault(); }}>
                        <input type="hidden" name="id" value={j.id} />
                        <input type="hidden" name="customerId" value={customerId} />
                        <button className="btn-ghost px-2 text-red-600" aria-label="Sil"><Trash2 className="h-4 w-4" /></button>
                      </form>
                    </div>}
                  </div>
                )}
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ol>
  );
}
