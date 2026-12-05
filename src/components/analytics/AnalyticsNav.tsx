"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { BarChart3, Boxes, CalendarClock, FileSpreadsheet, MapPin, Package, Users } from "lucide-react";

export const ANALYTICS_TABS = [
  { href: "/analizler", label: "Genel bakış", icon: BarChart3 },
  { href: "/analizler/urunler", label: "En çok satanlar", icon: Package },
  { href: "/analizler/aileler", label: "Ürün / model", icon: Boxes },
  { href: "/analizler/musteriler", label: "Müşteriler", icon: Users },
  { href: "/analizler/duzenli", label: "Düzenli müşteriler", icon: CalendarClock },
  { href: "/analizler/faturalar", label: "Faturalar", icon: FileSpreadsheet },
  { href: "/analizler/bolgeler", label: "Bölgeler", icon: MapPin },
];
/** Sekmeler arasında dönem ve para birimi korunur */
const KEEP = ["donem", "baslangic", "bitis", "para"];

export function AnalyticsNav() {
  const pathname = usePathname();
  const sp = useSearchParams();
  const qs = new URLSearchParams();
  for (const k of KEEP) { const v = sp.get(k); if (v) qs.set(k, v); }
  const q = qs.toString();
  const ref = useRef<HTMLElement>(null);
  // Mobilde etkin sekme görünür alana kaysın
  useEffect(() => { ref.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [pathname]);
  return (
    <nav ref={ref} className="-mx-1 mb-5 flex gap-1 overflow-x-auto px-1 pb-1" aria-label="Analiz sekmeleri" data-testid="analytics-nav">
      {ANALYTICS_TABS.map((t) => {
        const on = t.href === "/analizler" ? pathname === "/analizler" : pathname.startsWith(t.href);
        return (
          <Link key={t.href} aria-current={on ? "page" : undefined} href={q ? `${t.href}?${q}` : t.href} className={`relative flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${on ? "text-white" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"}`}>
            {on && <motion.span layoutId="analytics-tab" className="absolute inset-0 rounded-xl bg-brand-500 shadow-sm shadow-brand-500/30" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <t.icon className="relative h-4 w-4" />
            <span className="relative">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
