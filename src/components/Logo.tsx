export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-[11px] font-bold text-white shadow-lg shadow-brand-500/30">
        DC
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold">Demo CRM</div>
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">CRM & Reporting Dashboard</div>
      </div>
    </div>
  );
}
