"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";

/**
 * Folds filter fields behind a button on phones; always open from sm up.
 * Content is wrapped with `contents`, so the parent grid layout is preserved.
 */
export function MobileFilters({ children, active = 0 }: { children: React.ReactNode; active?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="btn-secondary min-h-11 sm:hidden" data-testid="mobile-filters-toggle">
        <SlidersHorizontal className="h-4 w-4" />
        {open ? "Hide filters" : "Filters"}
        {active > 0 && <span className="ml-1 rounded-full bg-brand-500 px-1.5 text-[11px] font-semibold text-white">{active}</span>}
      </button>
      <div className={open ? "contents" : "hidden sm:contents"}>{children}</div>
    </>
  );
}
