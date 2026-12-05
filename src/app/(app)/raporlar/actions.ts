"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function deleteReport(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  await prisma.report.deleteMany({ where: { id } });
  redirect("/raporlar");
}
