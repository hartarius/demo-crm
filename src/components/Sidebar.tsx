"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, FileText, LayoutDashboard, LogOut, MapPin, Menu, Receipt, Settings, Truck, UserCircle, Users, X } from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

type Props = { user: { name: string; email: string; role: "ADMIN" | "MANAGER" }; logout: () => Promise<void> };

export function Sidebar({ user, logout }: Props) {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard },
    { href: "/reports", label: "Reports", short: "Reports", icon: FileText },
    { href: "/customers", label: "Customers", short: "Customers", icon: Users },
    { href: "/dealers", label: "Dealers", short: "Dealers", icon: MapPin },
    { href: "/suppliers", label: "Suppliers", short: "Suppliers", icon: Truck },
    { href: "/purchases", label: "Purchases", short: "Purchases", icon: Receipt },
    { href: "/analytics", label: "Analytics", short: "Analytics", icon: BarChart3 },
    ...(user.role === "ADMIN" ? [{ href: "/admin", label: "Admin", short: "Admin", icon: Settings }] : []),
  ];
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  // Mobile bottom bar: 4 most-used pages + "Menu"; the rest live in a bottom sheet
  const primary = ["/", "/customers", "/dealers", "/analytics"];
  const bottom = items.filter((it) => primary.includes(it.href));
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const moreActive = !bottom.some((it) => active(it.href));

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-zinc-200 bg-white/80 px-4 py-5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80 lg:flex">
        <Logo className="mb-8 px-2" />
        <nav className="flex-1 space-y-1">
          {items.map((it) => (
            <Link key={it.href} href={it.href} className="relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
              {active(it.href) && (
                <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-brand-50 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:ring-brand-500/30" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <it.icon className={`relative h-4 w-4 ${active(it.href) ? "text-brand-600 dark:text-brand-400" : ""}`} />
              <span className={`relative ${active(it.href) ? "text-zinc-900 dark:text-white" : ""}`}>{it.label}</span>
            </Link>
          ))}
        </nav>
        <div className="space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <Link href="/account" className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800/60">
            <UserCircle className="h-8 w-8 text-zinc-400" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-medium">{user.name}</div>
              <div className="truncate text-xs text-zinc-500">{user.role === "ADMIN" ? "Admin" : "Manager"}</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action={logout} className="flex-1">
              <button className="btn-ghost w-full justify-start"><LogOut className="h-4 w-4" /> Sign out</button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80 lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link href="/account" className="btn-ghost px-2" aria-label="My account"><UserCircle className="h-5 w-5" /></Link>
          <form action={logout}><button className="btn-ghost px-2" aria-label="Sign out"><LogOut className="h-5 w-5" /></button></form>
        </div>
      </header>

      {/* Mobile bottom bar */}
      <nav className="fixed inset-x-0 bottom-0 z-[60] flex border-t border-zinc-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90 lg:hidden" aria-label="Main menu" data-testid="bottom-nav">
        {bottom.map((it) => (
          <Link key={it.href} href={it.href} className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${active(it.href) ? "text-brand-600 dark:text-brand-400" : "text-zinc-500"}`}>
            <it.icon className="h-5 w-5" />
            <span className="truncate">{it.short}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-menu" className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${open || moreActive ? "text-brand-600 dark:text-brand-400" : "text-zinc-500"}`} data-testid="nav-more">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          <span>Menu</span>
        </button>
      </nav>

      {/* Mobile menu sheet */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[55] bg-zinc-950/40 backdrop-blur-sm lg:hidden" />
            <motion.div
              key="sheet" id="mobile-menu" role="dialog" aria-label="Menu"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-[58] max-h-[75vh] overflow-y-auto rounded-t-3xl border-t border-zinc-200 bg-white p-4 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 lg:hidden"
              data-testid="mobile-menu"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {items.map((it) => (
                  <Link key={it.href} href={it.href} className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center text-xs font-medium ring-1 transition ${active(it.href) ? "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/30" : "text-zinc-700 ring-zinc-200 hover:bg-zinc-50 dark:text-zinc-300 dark:ring-zinc-800 dark:hover:bg-zinc-900"}`}>
                    <it.icon className="h-5 w-5" />
                    {it.label}
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                <Link href="/account" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 hover:bg-zinc-100 dark:hover:bg-zinc-800/60">
                  <UserCircle className="h-7 w-7 shrink-0 text-zinc-400" />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-sm font-medium">{user.name}</span>
                    <span className="block truncate text-xs text-zinc-500">{user.role === "ADMIN" ? "Admin" : "Manager"}</span>
                  </span>
                </Link>
                <form action={logout}><button className="btn-secondary min-h-11"><LogOut className="h-4 w-4" /> Sign out</button></form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
