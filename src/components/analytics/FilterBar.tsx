"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { CalendarRange, Loader2 } from "lucide-react";
import { PERIODS } from "@/lib/analytics/period";

type Props = { period: string; fromDay: string; toDay: string; currency: string; currencies: { currency: string; count: number }[] };

export function FilterBar({ period, fromDay, toDay, currency, currencies }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [custom, setCustom] = useState(period === "ozel");
  const [a, setA] = useState(fromDay);
  const [b, setB] = useState(toDay);

  const go = (over: Record<string, string | null>) => {
    const q = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(over)) (v ? q.set(k, v) : q.delete(k));
    start(() => router.push(`${pathname}?${q.toString()}`, { scroll: false }));
  };

  return (
    <div className="card mb-5 flex flex-wrap items-center gap-2 p-3" data-testid="analytics-filter">
      <div className="flex flex-wrap gap-1">
        {PERIODS.map((p) => {
          const on = p.key === "ozel" ? custom : !custom && period === p.key;
          return (
            <button key={p.key} type="button" data-period={p.key}
              onClick={() => (p.key === "ozel" ? setCustom(true) : (setCustom(false), go({ donem: p.key, baslangic: null, bitis: null })))}
              className={`relative rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${on ? "text-brand-700 dark:text-brand-300" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"}`}>
              {on && <motion.span layoutId="period-pill" className="absolute inset-0 rounded-lg bg-brand-50 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:ring-brand-500/30" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="relative">{p.label}</span>
            </button>
          );
        })}
      </div>
      {custom && (
        <motion.form initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex flex-wrap items-center gap-1.5"
          onSubmit={(e) => { e.preventDefault(); go({ donem: "ozel", baslangic: a, bitis: b }); }}>
          <CalendarRange className="h-4 w-4 text-zinc-400" />
          <input type="date" value={a} onChange={(e) => setA(e.target.value)} className="input w-auto py-1 text-xs" aria-label="Başlangıç" name="baslangic" />
          <span className="text-zinc-400">–</span>
          <input type="date" value={b} onChange={(e) => setB(e.target.value)} className="input w-auto py-1 text-xs" aria-label="Bitiş" name="bitis" />
          <button className="btn-secondary px-3 py-1 text-xs">Uygula</button>
        </motion.form>
      )}
      <div className="ml-auto flex items-center gap-2">
        {pending && <Loader2 className="h-4 w-4 animate-spin text-brand-500" />}
        <label className="text-xs text-zinc-500" htmlFor="para">Para birimi</label>
        <select id="para" value={currency} onChange={(e) => go({ para: e.target.value })} className="input w-auto py-1 text-xs" data-testid="currency-select">
          {currencies.map((c) => <option key={c.currency} value={c.currency}>{c.currency} ({c.count.toLocaleString("tr-TR")} fatura)</option>)}
        </select>
      </div>
    </div>
  );
}
