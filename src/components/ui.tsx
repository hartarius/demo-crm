import Link from "next/link";
import type { JobStatus } from "@prisma/client";
import { statusMeta } from "@/lib/jobs";

export function BotBadge({ name, color }: { name: string; color: string }) {
  return (
    <span className="chip" style={{ background: `${color}1a`, color }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {name}
    </span>
  );
}

export function StatusBadge({ status }: { status: JobStatus }) {
  const m = statusMeta(status);
  return <span className={`chip ${m.className}`}>{m.label}</span>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, text, href, cta }: { title: string; text?: string; href?: string; cta?: string }) {
  return (
    <div className="card grid place-items-center px-6 py-14 text-center">
      <div className="mb-1 font-medium">{title}</div>
      {text && <p className="max-w-md text-sm text-zinc-500">{text}</p>}
      {href && cta && <Link href={href} className="btn-primary mt-4">{cta}</Link>}
    </div>
  );
}
