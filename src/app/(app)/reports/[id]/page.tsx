import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, KeyRound } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { extractCharts } from "@/lib/md-tables";
import { ReportCharts } from "@/components/charts/ReportCharts";
import { Markdown } from "@/components/Markdown";
import { FadeIn } from "@/components/Motion";
import { BotBadge } from "@/components/ui";
import { deleteReport } from "../actions";
import { ConfirmButton } from "@/components/ConfirmButton";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const r = await prisma.report.findUnique({ where: { id: (await params).id }, select: { title: true } });
  return { title: r?.title ?? "Report" };
}

export default async function ReportDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const report = await prisma.report.findUnique({ where: { id }, include: { bot: true, apiKey: { select: { label: true, prefix: true } } } });
  if (!report) notFound();
  const charts = extractCharts(report.body);

  return (
    <>
      <Link href="/reports" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
        <ArrowLeft className="h-4 w-4" /> Reports
      </Link>
      <FadeIn className="mb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Link href={`/reports?bot=${report.bot.slug}`}><BotBadge name={report.bot.name} color={report.bot.color} /></Link>
          {report.tags.map((t) => (
            <Link key={t} href={`/reports?tag=${encodeURIComponent(t)}`} className="chip bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300">#{t}</Link>
          ))}
        </div>
        <h1 className="page-title">{report.title}</h1>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> Report date: {fmtDate(report.reportDate)}</span>
          <span>Received: {fmtDateTime(report.createdAt)}</span>
          {report.apiKey && user?.role === "ADMIN" && <span className="inline-flex items-center gap-1"><KeyRound className="h-3.5 w-3.5" /> {report.apiKey.label} ({report.apiKey.prefix}…)</span>}
        </div>
      </FadeIn>

      <ReportCharts tables={charts} />

      <FadeIn delay={0.1} className="card p-5 sm:p-8">
        <Markdown>{report.body}</Markdown>
      </FadeIn>

      {user?.role === "ADMIN" && (
        <form action={deleteReport} className="mt-6 flex justify-end">
          <input type="hidden" name="id" value={report.id} />
          <ConfirmButton className="btn-danger text-xs" message="This report will be deleted. Are you sure?">Delete report</ConfirmButton>
        </form>
      )}
    </>
  );
}
