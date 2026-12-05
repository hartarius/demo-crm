"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, passwordProblem, requireAdmin } from "@/lib/auth";
import { createApiKey } from "@/lib/apikey";
import { slugify } from "@/lib/bots";
import { randomToken } from "@/lib/crypto";
import { DEMO_BLOCKED, isDemoUser } from "@/lib/demo";

export type AdminState = { error?: string; ok?: string; secret?: string };

export async function createUser(_p: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return { error: DEMO_BLOCKED };
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const role = form.get("role") === "ADMIN" ? "ADMIN" : "MANAGER";
  let password = String(form.get("password") ?? "");
  if (!name) return { error: "Ad soyad zorunlu." };
  if (!z.email().safeParse(email).success) return { error: "Geçerli bir e-posta girin." };
  if (await prisma.user.findUnique({ where: { email } })) return { error: "Bu e-posta ile bir kullanıcı zaten var." };
  const generated = !password;
  if (generated) password = randomToken(9) + "7";
  const prob = passwordProblem(password);
  if (prob) return { error: prob };
  await prisma.user.create({ data: { name, email, role, passwordHash: await hashPassword(password) } });
  revalidatePath("/yonetim");
  return { ok: `${name} eklendi.`, secret: generated ? password : undefined };
}

export async function toggleUser(form: FormData) {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return; // demo hesabında kapalı
  const id = String(form.get("id"));
  if (id === admin.id) return;
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) return;
  await prisma.user.update({ where: { id }, data: { active: !u.active } });
  if (u.active) await prisma.session.deleteMany({ where: { userId: id } });
  revalidatePath("/yonetim");
}

export async function setRole(form: FormData) {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return; // demo hesabında kapalı
  const id = String(form.get("id"));
  if (id === admin.id) return;
  const role = form.get("role") === "ADMIN" ? "ADMIN" : "MANAGER";
  await prisma.user.update({ where: { id }, data: { role } });
  revalidatePath("/yonetim");
}

export async function resetPassword(_p: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return { error: DEMO_BLOCKED };
  const id = String(form.get("id"));
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) return { error: "Kullanıcı bulunamadı." };
  const password = randomToken(9) + "7";
  await prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
  await prisma.session.deleteMany({ where: { userId: id } });
  revalidatePath("/yonetim");
  return { ok: `${u.name} için yeni geçici şifre:`, secret: password };
}

export async function createKey(_p: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return { error: DEMO_BLOCKED };
  const botId = String(form.get("botId") ?? "");
  const label = String(form.get("label") ?? "").trim() || "Ana anahtar";
  const bot = await prisma.bot.findUnique({ where: { id: botId } });
  if (!bot) return { error: "Bot bulunamadı." };
  const { plain } = await createApiKey(bot.id, label, admin.id);
  revalidatePath("/yonetim");
  return { ok: `${bot.name} için anahtar oluşturuldu. Bu anahtar bir daha gösterilmeyecek, şimdi kopyalayın:`, secret: plain };
}

export async function revokeKey(form: FormData) {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return; // demo hesabında kapalı
  await prisma.apiKey.update({ where: { id: String(form.get("id")) }, data: { revokedAt: new Date() } });
  revalidatePath("/yonetim");
}

export async function createBot(_p: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return { error: DEMO_BLOCKED };
  const name = String(form.get("name") ?? "").trim();
  const color = /^#[0-9a-f]{6}$/i.test(String(form.get("color"))) ? String(form.get("color")) : "#64748b";
  if (!name) return { error: "Bot adı zorunlu." };
  const slug = slugify(name);
  if (!slug) return { error: "Geçersiz ad." };
  if (await prisma.bot.findUnique({ where: { slug } })) return { error: "Bu isimde bir bot zaten var." };
  await prisma.bot.create({ data: { name, slug, color, description: String(form.get("description") ?? "").trim() || null } });
  revalidatePath("/yonetim");
  return { ok: `${name} eklendi.` };
}
