"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { JobStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { dayToDate, parseLocaleNumber } from "@/lib/format";
import { JOB_STATUSES } from "@/lib/jobs";

export type FormState = { error?: string; ok?: boolean; fieldErrors?: Record<string, string> };

const splitList = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const opt = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s ? s : null;
};

function readCustomer(form: FormData) {
  const companyName = String(form.get("companyName") ?? "").trim();
  const phones = splitList(form.get("phones"));
  const emails = splitList(form.get("emails")).map((e) => e.toLowerCase());
  const fieldErrors: Record<string, string> = {};
  if (!companyName) fieldErrors.companyName = "Firma adı zorunlu.";
  if (companyName.length > 200) fieldErrors.companyName = "Firma adı çok uzun.";
  const badEmail = emails.find((e) => !z.email().safeParse(e).success);
  if (badEmail) fieldErrors.emails = `Geçersiz e-posta: ${badEmail}`;
  const badPhone = phones.find((p) => !/^[+0-9 ()\-./]{7,25}$/.test(p));
  if (badPhone) fieldErrors.phones = `Geçersiz telefon: ${badPhone}`;
  return {
    fieldErrors,
    data: {
      companyName,
      contactName: opt(form.get("contactName")),
      phones,
      emails,
      city: opt(form.get("city")),
      source: opt(form.get("source")),
      notes: opt(form.get("notes")),
    },
  };
}

export async function saveCustomer(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const id = opt(form.get("id"));
  const { fieldErrors, data } = readCustomer(form);
  if (Object.keys(fieldErrors).length) return { error: "Lütfen işaretli alanları düzeltin.", fieldErrors };
  let customerId = id;
  if (id) {
    await prisma.customer.update({ where: { id }, data: { ...data, updatedById: user.id } });
  } else {
    const c = await prisma.customer.create({ data: { ...data, createdById: user.id, updatedById: user.id } });
    customerId = c.id;
  }
  revalidatePath("/musteriler");
  redirect(`/musteriler/${customerId}`);
}

export async function deleteCustomer(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  await prisma.customer.deleteMany({ where: { id } });
  revalidatePath("/musteriler");
  redirect("/musteriler");
}

const STATUS_VALUES = JOB_STATUSES.map((s) => s.value) as JobStatus[];

export async function saveJob(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const id = opt(form.get("id"));
  const customerId = String(form.get("customerId") ?? "");
  const date = String(form.get("date") ?? "");
  const product = String(form.get("product") ?? "").trim();
  const quantity = Number(String(form.get("quantity") ?? "1").trim() || "1");
  const amountRaw = String(form.get("amount") ?? "").trim();
  const amount = amountRaw ? parseLocaleNumber(amountRaw) : null;
  const status = String(form.get("status") ?? "TEKLIF") as JobStatus;
  const fieldErrors: Record<string, string> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fieldErrors.date = "Tarih seçin.";
  if (!product) fieldErrors.product = "Ürün/hizmet zorunlu.";
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) fieldErrors.quantity = "Adet 1 veya daha büyük tam sayı olmalı.";
  if (amountRaw && (amount === null || amount < 0)) fieldErrors.amount = "Tutar anlaşılamadı (ör. 12.500,00).";
  if (!STATUS_VALUES.includes(status)) fieldErrors.status = "Geçersiz durum.";
  if (Object.keys(fieldErrors).length) return { error: "Lütfen işaretli alanları düzeltin.", fieldErrors };

  const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } });
  if (!customer) return { error: "Müşteri bulunamadı." };

  const data = { date: dayToDate(date), product, quantity, amount, status, note: opt(form.get("note")), updatedById: user.id };
  if (id) await prisma.job.update({ where: { id, customerId }, data });
  else await prisma.job.create({ data: { ...data, customerId, createdById: user.id } });
  await prisma.customer.update({ where: { id: customerId }, data: { updatedAt: new Date() } });
  revalidatePath(`/musteriler/${customerId}`);
  return { ok: true };
}

export async function deleteJob(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const customerId = String(form.get("customerId") ?? "");
  await prisma.job.deleteMany({ where: { id, customerId } });
  revalidatePath(`/musteriler/${customerId}`);
}
