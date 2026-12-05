"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { createSession, destroySession, loginBlocked, loginFailed, loginSucceeded, verifyPassword } from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const ip = (await headers()).get("cf-connecting-ip") ?? (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${email}|${ip}`;
  if (await loginBlocked(key)) return { error: "Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin." };
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const ok = user && user.active && (await verifyPassword(password, user.passwordHash));
  if (!ok) {
    await loginFailed(key);
    return { error: "E-posta veya şifre hatalı." };
  }
  await loginSucceeded(key);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/giris");
}
