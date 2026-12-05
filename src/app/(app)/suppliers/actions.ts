"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export type NoteState = { error?: string; ok?: string };

/** Hand-written note on a supplier (ERP import never touches this field) */
export async function saveSupplierNotes(_p: NoteState, form: FormData): Promise<NoteState> {
  const user = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const notes = String(form.get("notes") ?? "").trim();
  if (notes.length > 10_000) return { error: "The note is too long." };
  const r = await prisma.supplier.updateMany({ where: { id }, data: { notes: notes || null, updatedById: user.id } });
  if (!r.count) return { error: "Supplier not found." };
  revalidatePath(`/suppliers/${id}`);
  return { ok: "Saved." };
}

/** Hand-written note on a purchase document */
export async function savePurchaseNotes(_p: NoteState, form: FormData): Promise<NoteState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const notes = String(form.get("notes") ?? "").trim();
  if (notes.length > 10_000) return { error: "The note is too long." };
  const r = await prisma.purchase.updateMany({ where: { id }, data: { notes: notes || null } });
  if (!r.count) return { error: "Document not found." };
  revalidatePath(`/purchases/${id}`);
  return { ok: "Saved." };
}
