"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { fmtInt, fmtMoney, fmtNum, fmtPct } from "@/lib/money";
import { toCsv } from "@/lib/analytics/csv";

export type Col = { key: string; label: string; type?: "text" | "int" | "num" | "money" | "pct" | "date"; href?: string; className?: string };
type Row = Record<string, string | number | null | undefined>;

const TZ = "Europe/Istanbul";
const fmtDate = (v: string) => new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(v));

function cell(v: Row[string], c: Col, currency: string) {
  if (v === null || v === undefined || v === "") return "—";
  switch (c.type) {
    case "int": return fmtInt(Number(v));
    case "num": return fmtNum(Number(v));
    case "money": return fmtMoney(Number(v), currency);
    case "pct": return fmtPct(Number(v));
    case "date": return fmtDate(String(v));
    default: return String(v);
  }
}

export function DataTable({ rows, cols, currency = "TL", fileName, initialSort, limit = 25, testId }: {
  rows: Row[]; cols: Col[]; currency?: string; fileName: string; initialSort?: { key: string; dir: "asc" | "desc" }; limit?: number; testId?: string;
}) {
  const [sort, setSort] = useState(initialSort ?? null);
  const [shown, setShown] = useState(limit);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const c = cols.find((x) => x.key === sort.key);
    const numeric = c?.type && c.type !== "text" && c.type !== "date";
    return [...rows].sort((a, b) => {
      const x = a[sort.key], y = b[sort.key];
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      const r = numeric ? Number(x) - Number(y) : String(x).localeCompare(String(y), "tr");
      return sort.dir === "asc" ? r : -r;
    });
  }, [rows, cols, sort]);

  const download = () => {
    const blob = new Blob([toCsv(sorted, cols)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${fileName}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const toggle = (k: string, type?: Col["type"]) => setSort((s) => (s?.key === k ? { key: k, dir: s.dir === "asc" ? "desc" : "asc" } : { key: k, dir: !type || type === "text" ? "asc" : "desc" }));

  return (
    <div data-testid={testId}>
      <div className="mb-2 flex items-center justify-between gap-2 text-xs text-zinc-500">
        <span>{fmtInt(rows.length)} satır</span>
        <button type="button" onClick={download} className="btn-secondary px-3 py-1 text-xs" data-testid="csv-export"><Download className="h-3.5 w-3.5" /> CSV / Excel</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              {cols.map((c) => (
                <th key={c.key} className={`whitespace-nowrap py-2 pr-3 ${c.type && c.type !== "text" && c.type !== "date" ? "text-right" : ""} ${c.className ?? ""}`}>
                  <button type="button" onClick={() => toggle(c.key, c.type)} className="inline-flex items-center gap-1 hover:text-zinc-800 dark:hover:text-zinc-200">
                    {c.label}{sort?.key === c.key && (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 tabular-nums dark:divide-zinc-800">
            {sorted.slice(0, shown).map((r, i) => (
              <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 20) * 0.015 }}>
                {cols.map((c) => {
                  const text = cell(r[c.key], c, currency);
                  const href = c.href ? r[c.href] : null;
                  return (
                    <td key={c.key} className={`py-2 pr-3 ${c.type && c.type !== "text" && c.type !== "date" ? "whitespace-nowrap text-right" : ""} ${c.type === "date" ? "whitespace-nowrap text-xs text-zinc-500" : ""} ${!c.type || c.type === "text" ? "min-w-[7rem]" : ""} ${c.className ?? ""}`}>
                      {href ? <Link href={String(href)} scroll={false} className="font-medium text-zinc-900 hover:text-brand-600 dark:text-zinc-100">{text}</Link> : text}
                    </td>
                  );
                })}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > shown && (
        <button type="button" onClick={() => setShown((s) => s + 50)} className="btn-ghost mt-2 w-full text-xs">Daha fazla göster ({fmtInt(sorted.length - shown)} satır daha)</button>
      )}
    </div>
  );
}
