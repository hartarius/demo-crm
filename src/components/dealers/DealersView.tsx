"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MapPin, Phone, Search, X } from "lucide-react";
import { GEO_ACCURACY, accuracyMeta, foldTr, type DealerDTO } from "@/lib/dealer-meta";
import { CHORO_STEPS } from "./choro";
import { fmtTRY } from "@/lib/format";

const DealerMap = dynamic(() => import("./DealerMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-zinc-500">
      <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Loading map…</span>
    </div>
  ),
});

export function DealersView({ dealers, canEdit = false }: { dealers: DealerDTO[]; canEdit?: boolean }) {
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [selected, setSelected] = useState<DealerDTO | null>(null);

  const base = useMemo(() => dealers.filter((d) => showInactive || d.active), [dealers, showInactive]);
  const cityCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of base) m.set(d.city || "—", (m.get(d.city || "—") ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr"));
  }, [base]);
  const provinceCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of base) if (d.city) m.set(foldTr(d.city), (m.get(foldTr(d.city)) ?? 0) + 1);
    return m;
  }, [base]);
  const pickCity = (name: string) => {
    const k = foldTr(name);
    const match = cityCounts.find(([c]) => foldTr(c) === k)?.[0] ?? name;
    setCity((cur) => (foldTr(cur) === k ? "" : match));
    setSelected(null);
  };
  const filtered = useMemo(() => {
    const k = foldTr(q.trim());
    return base.filter((d) => {
      if (city && (d.city || "—") !== city) return false;
      if (!k) return true;
      const hay = foldTr([d.name, d.title, d.city, d.district, d.address, d.contact, d.customer?.name].join(" "));
      const digits = q.replace(/\D/g, "");
      return hay.includes(k) || (digits.length >= 3 && (d.phone ?? "").replace(/\D/g, "").includes(digits));
    });
  }, [base, q, city]);
  const noLoc = filtered.filter((d) => d.lat == null).length;

  return (
    <div className="space-y-4">
      {/* Province chips */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
        <button onClick={() => setCity("")} className={`chip shrink-0 cursor-pointer transition ${!city ? "bg-brand-500 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"}`}>
          All <span className="opacity-70">{base.length}</span>
        </button>
        {cityCounts.map(([c, n]) => (
          <button key={c} onClick={() => setCity(city === c ? "" : c)} className={`chip shrink-0 cursor-pointer transition ${city === c ? "bg-brand-500 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"}`}>
            {c} <span className="opacity-70">{n}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        {/* List */}
        <div className="card order-2 flex min-h-0 flex-col lg:order-1 lg:h-[calc(100vh-15rem)]">
          <div className="space-y-2 border-b border-zinc-200 p-3 dark:border-zinc-800">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-9 pr-8" placeholder="Search dealer, district, contact, phone…" />
              {q && <button onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-700" aria-label="Clear"><X className="h-4 w-4" /></button>}
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
              <select value={city} onChange={(e) => setCity(e.target.value)} className="input w-auto py-1 text-xs">
                <option value="">All provinces ({cityCounts.length})</option>
                {[...cityCounts].sort((a, b) => a[0].localeCompare(b[0], "tr")).map(([c, n]) => <option key={c} value={c}>{c} ({n})</option>)}
              </select>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} className="accent-brand-500" /> Inactive
              </label>
            </div>
            <div className="text-xs text-zinc-500">{filtered.length} dealers{noLoc ? ` · ${noLoc} without location` : ""}</div>
          </div>
          <div className="max-h-[60vh] flex-1 overflow-y-auto p-2 lg:max-h-none">
            <AnimatePresence initial={false}>
              {filtered.map((d, i) => {
                const m = accuracyMeta(d.geoAccuracy);
                const isSel = selected?.id === d.id;
                return (
                  <motion.button
                    layout
                    key={d.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 15) * 0.02 } }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    onClick={() => { setSelected(d); if (typeof window !== "undefined" && window.innerWidth < 1024) document.getElementById("dealer-map")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                    className={`mb-1 block w-full rounded-xl px-3 py-2.5 text-left transition ${isSel ? "bg-brand-50 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:ring-brand-500/30" : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60"} ${d.active ? "" : "opacity-60"}`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: m.color }} title={`Location: ${m.label}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium">{d.name}</span>
                          {d.customer && d.customer.total > 0 && <span className="shrink-0 text-xs font-medium text-zinc-500">{fmtTRY(d.customer.total)}</span>}
                        </div>
                        <div className="flex items-center gap-1 truncate text-xs text-zinc-500">
                          <MapPin className="h-3 w-3 shrink-0" /> {[d.district, d.city].filter(Boolean).join(" / ") || "—"}
                          {!d.active && <span className="chip ml-1 bg-zinc-100 py-0 text-[10px] dark:bg-zinc-800">Inactive</span>}
                        </div>
                        {d.phone && <div className="flex items-center gap-1 text-xs text-zinc-400"><Phone className="h-3 w-3" /> {d.phone}</div>}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </AnimatePresence>
            {!filtered.length && <p className="p-6 text-center text-sm text-zinc-500">No matching dealers.</p>}
          </div>
        </div>

        {/* Map */}
        <motion.div id="dealer-map" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="card relative isolate order-1 h-[55vh] overflow-hidden lg:order-2 lg:h-[calc(100vh-15rem)]">
          <DealerMap canEdit={canEdit} dealers={filtered} selected={selected} onSelect={setSelected} counts={provinceCounts} city={city} onCity={pickCity} />
          <div className="pointer-events-none absolute bottom-3 left-3 z-[500] hidden space-y-2 rounded-xl bg-zinc-950/80 px-3 py-2 text-[11px] text-zinc-300 shadow-lg ring-1 ring-white/10 backdrop-blur sm:block">
            <div>
              <div className="mb-1 font-medium text-zinc-400">Dealers by province</div>
              <div className="flex items-center gap-1">
                {[...CHORO_STEPS].reverse().map((s) => (
                  <div key={s.label} className="text-center"><div className="h-2.5 w-7 rounded-sm" style={{ background: s.color }} /><div className="mt-0.5 text-[10px] text-zinc-400">{s.label}</div></div>
                ))}
              </div>
            </div>
            <div className="space-y-0.5 border-t border-white/10 pt-1.5">
              {Object.entries(GEO_ACCURACY).filter(([k]) => k !== "none").map(([k, v]) => (
                <div key={k} className="flex items-center gap-1.5" title={v.hint}><span className="h-2 w-2 rounded-full" style={{ background: v.color }} /> {v.label}</div>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-1 right-2 z-[500] text-[10px] text-zinc-500">Province borders: Natural Earth</div>
          <div className="pointer-events-none absolute right-3 top-3 z-[500] rounded-lg bg-zinc-950/70 px-2.5 py-1 text-[11px] text-zinc-400 ring-1 ring-white/10 backdrop-blur">
            {city ? <>Filter: <span className="font-medium text-brand-300">{city}</span> · click the province again to clear</> : "Click a province to filter"}
          </div>
        </motion.div>
      </div>
      {selected && (
        <p className="text-center text-xs text-zinc-400 lg:hidden">
          Selected: {canEdit ? <Link className="text-brand-600" href={`/dealers/${selected.id}/edit`}>{selected.name}</Link> : selected.name}
        </p>
      )}
    </div>
  );
}
