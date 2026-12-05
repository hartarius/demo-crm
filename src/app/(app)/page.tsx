import Link from "next/link";
import { ArrowRight, Briefcase, FileText, TrendingUp, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fmtDate, fmtTRY, isoDay } from "@/lib/format";
import { JOB_STATUSES, OPEN_STATUSES } from "@/lib/jobs";
import { ActivityChart } from "@/components/charts/ActivityChart";
import { StatusDonut } from "@/components/charts/StatusDonut";
import { FadeIn, Stagger, StaggerItem } from "@/components/Motion";
import { BotBadge, PageHeader, StatusBadge } from "@/components/ui";

export const metadata = { title: "Dashboard" };

const DAYS = 30;

export default async function Dashboard() {
  const user = await requireUser();
  const since = new Date(Date.now() - (DAYS - 1) * 86400_000);
  since.setHours(0, 0, 0, 0);
  const week = new Date(Date.now() - 7 * 86400_000);

  const [bots, totalReports, weekReports, recentForChart, customerCount, openJobs, statusGroups, recentJobs] = await Promise.all([
    prisma.bot.findMany({
      where: { active: true },
      orderBy: { createdAt: "asc" },
      include: {
        _count: { select: { reports: true } },
        reports: { orderBy: { reportDate: "desc" }, take: 3, select: { id: true, title: true, reportDate: true, tags: true } },
      },
    }),
    prisma.report.count(),
    prisma.report.count({ where: { reportDate: { gte: week } } }),
    prisma.report.findMany({ where: { reportDate: { gte: since } }, select: { reportDate: true, botId: true } }),
    prisma.customer.count(),
    prisma.job.aggregate({ where: { status: { in: OPEN_STATUSES } }, _count: true, _sum: { amount: true } }),
    prisma.job.groupBy({ by: ["status"], _count: true }),
    prisma.job.findMany({ orderBy: { updatedAt: "desc" }, take: 5, include: { customer: { select: { id: true, companyName: true } } } }),
  ]);

  // Daily report counts per bot for the last 30 days
  const days: Record<string, string | number>[] = [];
  const idx = new Map<string, Record<string, string | number>>();
  for (let i = 0; i < DAYS; i++) {
    const d = new Date(since.getTime() + i * 86400_000);
    const key = isoDay(d);
    const row: Record<string, string | number> = { day: `${key.slice(5, 7)}/${key.slice(8, 10)}` };
    for (const b of bots) row[b.id] = 0;
    days.push(row);
    idx.set(key, row);
  }
  for (const r of recentForChart) {
    const row = idx.get(isoDay(r.reportDate));
    if (row && typeof row[r.botId] === "number") row[r.botId] = (row[r.botId] as number) + 1;
  }

  const donut = JOB_STATUSES.map((s) => ({
    name: s.label,
    value: statusGroups.find((g) => g.status === s.value)?._count ?? 0,
    color: { TEKLIF: "#f59e0b", SIPARIS: "#3b82f6", URETIMDE: "#8b5cf6", TESLIM_EDILDI: "#10b981", IPTAL: "#a1a1aa" }[s.value],
  })).filter((d) => d.value > 0);

  const stats = [
    { label: "Total reports", value: totalReports.toLocaleString("en-US"), icon: FileText, href: "/reports" },
    { label: "Last 7 days", value: weekReports.toLocaleString("en-US"), icon: TrendingUp, href: "/reports" },
    { label: "Customers", value: customerCount.toLocaleString("en-US"), icon: Users, href: "/customers" },
    { label: "Open jobs", value: openJobs._count.toLocaleString("en-US"), sub: fmtTRY(openJobs._sum.amount ?? 0), icon: Briefcase, href: "/customers" },
  ];

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]} 👋`} subtitle="Latest bot reports and a summary of customer jobs" />

      <Stagger className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <StaggerItem key={s.label}>
            <Link href={s.href} className="card group block h-full p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">{s.label}</span>
                <s.icon className="h-4 w-4 text-brand-500" />
              </div>
              <div className="mt-2 text-3xl font-semibold tracking-tight">{s.value}</div>
              {s.sub && <div className="text-xs text-zinc-500">{s.sub} open amount</div>}
            </Link>
          </StaggerItem>
        ))}
      </Stagger>

      <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <FadeIn delay={0.1} className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Report flow · last {DAYS} days</h2>
          </div>
          <ActivityChart data={days} bots={bots.map((b) => ({ key: b.id, name: b.name, color: b.color }))} />
        </FadeIn>
        <FadeIn delay={0.15} className="card p-5">
          <h2 className="mb-1 font-semibold">Job statuses</h2>
          <StatusDonut data={donut} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {donut.map((d) => (
              <span key={d.name} className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <span className="h-2 w-2 rounded-full" style={{ background: d.color }} /> {d.name} {d.value}
              </span>
            ))}
          </div>
        </FadeIn>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Bots</h2>
      <Stagger className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {bots.map((b) => (
          <StaggerItem key={b.id} className="card flex flex-col p-5">
            <div className="mb-3 flex items-center justify-between">
              <BotBadge name={b.name} color={b.color} />
              <span className="text-xs text-zinc-500">{b._count.reports} reports</span>
            </div>
            <p className="mb-3 text-xs text-zinc-500">{b.description}</p>
            <ul className="flex-1 space-y-2">
              {b.reports.length === 0 && <li className="text-sm text-zinc-400">No reports yet.</li>}
              {b.reports.map((r) => (
                <li key={r.id}>
                  <Link href={`/reports/${r.id}`} className="block rounded-xl border border-transparent px-3 py-2 transition hover:border-zinc-200 hover:bg-zinc-50 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/50">
                    <div className="line-clamp-1 text-sm font-medium" title={r.title}>{r.title}</div>
                    <div className="text-xs text-zinc-500">{fmtDate(r.reportDate)}</div>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/reports?bot=${b.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:gap-2 dark:text-brand-400">
              View all <ArrowRight className="h-3.5 w-3.5 transition-all" />
            </Link>
          </StaggerItem>
        ))}
      </Stagger>

      <h2 className="mb-3 text-lg font-semibold">Recently updated jobs</h2>
      <FadeIn delay={0.2} className="card divide-y divide-zinc-100 dark:divide-zinc-800">
        {recentJobs.length === 0 && <p className="p-5 text-sm text-zinc-500">No jobs yet.</p>}
        {recentJobs.map((j) => (
          <Link key={j.id} href={`/customers/${j.customer.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{j.customer.companyName}</div>
              <div className="truncate text-xs text-zinc-500">{j.product} · {j.quantity} pcs · {fmtDate(j.date)}</div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden text-sm tabular-nums sm:inline">{fmtTRY(j.amount)}</span>
              <StatusBadge status={j.status} />
            </div>
          </Link>
        ))}
      </FadeIn>
    </>
  );
}
