"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { BarChart3, Boxes, CalendarClock, FileSpreadsheet, MapPin, Package, Users } from "lucide-react";

export const ANALYTICS_TABS = [
  { href: "/analytics", label: "Overview", icon: BarChart3 },
  { href: "/analytics/products", label: "Top sellers", icon: Package },
  { href: "/analytics/families", label: "Products / models", icon: Boxes },
  { href: "/analytics/customers", label: "Customers", icon: Users },
  { href: "/analytics/recurring", label: "Recurring customers", icon: CalendarClock },
  { href: "/analytics/invoices", label: "Invoices", icon: FileSpreadsheet },
  { href: "/analytics/regions", label: "Regions", icon: MapPin },
];
/** Period and currency are preserved when switching tabs */
const KEEP = ["period", "from", "to", "currency"];

export function AnalyticsNav() {
  const pathname = usePathname();
  const sp = useSearchParams();
  const qs = new URLSearchParams();
  for (const k of KEEP) { const v = sp.get(k); if (v) qs.set(k, v); }
  const q = qs.toString();
  const ref = useRef<HTMLElement>(null);
  // Scroll the active tab into view on mobile
  useEffect(() => { ref.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [pathname]);
  return (
    <nav ref={ref} className="-mx-1 mb-5 flex gap-1 overflow-x-auto px-1 pb-1" aria-label="Analytics tabs" data-testid="analytics-nav">
      {ANALYTICS_TABS.map((t) => {
        const on = t.href === "/analytics" ? pathname === "/analytics" : pathname.startsWith(t.href);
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
