"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export type NoteState = { error?: string; ok?: string };

/** Tedarikçiye elle not (ERP aktarımı bu alana dokunmaz) */
export async function saveSupplierNotes(_p: NoteState, form: FormData): Promise<NoteState> {
  const user = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const notes = String(form.get("notes") ?? "").trim();
  if (notes.length > 10_000) return { error: "Not çok uzun." };
  const r = await prisma.supplier.updateMany({ where: { id }, data: { notes: notes || null, updatedById: user.id } });
  if (!r.count) return { error: "Tedarikçi bulunamadı." };
  revalidatePath(`/tedarikciler/${id}`);
  return { ok: "Kaydedildi." };
}

/** Alış belgesine elle not */
export async function savePurchaseNotes(_p: NoteState, form: FormData): Promise<NoteState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const notes = String(form.get("notes") ?? "").trim();
  if (notes.length > 10_000) return { error: "Not çok uzun." };
  const r = await prisma.purchase.updateMany({ where: { id }, data: { notes: notes || null } });
  if (!r.count) return { error: "Belge bulunamadı." };
  revalidatePath(`/alislar/${id}`);
  return { ok: "Kaydedildi." };
}
