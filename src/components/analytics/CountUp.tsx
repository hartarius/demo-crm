"use client";

import { useEffect, useRef } from "react";
import { animate, useInView } from "framer-motion";
import { fmtInt, fmtMoney, fmtNum, fmtPct } from "@/lib/money";

type Kind = "money" | "int" | "num" | "pct";
export function CountUp({ value, kind = "int", currency = "TL", duration = 1.2, digits }: { value: number; kind?: Kind; currency?: string; duration?: number; digits?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const format = (n: number) => (kind === "money" ? fmtMoney(n, currency, digits ?? 0) : kind === "pct" ? fmtPct(n, digits ?? 1) : kind === "num" ? fmtNum(n, digits ?? 1) : fmtInt(n));
  useEffect(() => {
    if (!inView || !ref.current) return;
    const el = ref.current;
    const c = animate(0, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { el.textContent = format(v); } });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value]);
  return <span ref={ref} className="tabular-nums" data-value={value}>{format(0)}</span>;
}
