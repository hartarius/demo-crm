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
  if (!name) return { error: "Full name is required." };
  if (!z.email().safeParse(email).success) return { error: "Enter a valid email." };
  if (await prisma.user.findUnique({ where: { email } })) return { error: "A user with this email already exists." };
  const generated = !password;
  if (generated) password = randomToken(9) + "7";
  const prob = passwordProblem(password);
  if (prob) return { error: prob };
  await prisma.user.create({ data: { name, email, role, passwordHash: await hashPassword(password) } });
  revalidatePath("/admin");
  return { ok: `${name} added.`, secret: generated ? password : undefined };
}

export async function toggleUser(form: FormData) {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return; // disabled for the demo account
  const id = String(form.get("id"));
  if (id === admin.id) return;
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) return;
  await prisma.user.update({ where: { id }, data: { active: !u.active } });
  if (u.active) await prisma.session.deleteMany({ where: { userId: id } });
  revalidatePath("/admin");
}

export async function setRole(form: FormData) {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return; // disabled for the demo account
  const id = String(form.get("id"));
  if (id === admin.id) return;
  const role = form.get("role") === "ADMIN" ? "ADMIN" : "MANAGER";
  await prisma.user.update({ where: { id }, data: { role } });
  revalidatePath("/admin");
}

export async function resetPassword(_p: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return { error: DEMO_BLOCKED };
  const id = String(form.get("id"));
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) return { error: "User not found." };
  const password = randomToken(9) + "7";
  await prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
  await prisma.session.deleteMany({ where: { userId: id } });
  revalidatePath("/admin");
  return { ok: `New temporary password for ${u.name}:`, secret: password };
}

export async function createKey(_p: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return { error: DEMO_BLOCKED };
  const botId = String(form.get("botId") ?? "");
  const label = String(form.get("label") ?? "").trim() || "Main key";
  const bot = await prisma.bot.findUnique({ where: { id: botId } });
  if (!bot) return { error: "Bot not found." };
  const { plain } = await createApiKey(bot.id, label, admin.id);
  revalidatePath("/admin");
  return { ok: `A key was created for ${bot.name}. It will not be shown again — copy it now:`, secret: plain };
}

export async function revokeKey(form: FormData) {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return; // disabled for the demo account
  await prisma.apiKey.update({ where: { id: String(form.get("id")) }, data: { revokedAt: new Date() } });
  revalidatePath("/admin");
}

export async function createBot(_p: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (isDemoUser(admin)) return { error: DEMO_BLOCKED };
  const name = String(form.get("name") ?? "").trim();
  const color = /^#[0-9a-f]{6}$/i.test(String(form.get("color"))) ? String(form.get("color")) : "#64748b";
  if (!name) return { error: "Bot name is required." };
  const slug = slugify(name);
  if (!slug) return { error: "Invalid name." };
  if (await prisma.bot.findUnique({ where: { slug } })) return { error: "A bot with this name already exists." };
  await prisma.bot.create({ data: { name, slug, color, description: String(form.get("description") ?? "").trim() || null } });
  revalidatePath("/admin");
  return { ok: `${name} added.` };
}
