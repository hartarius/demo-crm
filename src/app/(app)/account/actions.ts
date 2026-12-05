"use server";

import { prisma } from "@/lib/db";
import { createSession, hashPassword, passwordProblem, requireUser, verifyPassword } from "@/lib/auth";
import { DEMO_BLOCKED, isDemoUser } from "@/lib/demo";

export type PwState = { error?: string; ok?: string };

export async function changePassword(_p: PwState, form: FormData): Promise<PwState> {
  const me = await requireUser();
  if (isDemoUser(me)) return { error: DEMO_BLOCKED };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const again = String(form.get("again") ?? "");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "Current password is incorrect." };
  if (next !== again) return { error: "The new passwords do not match." };
  const prob = passwordProblem(next);
  if (prob) return { error: prob };
  await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } });
  await prisma.session.deleteMany({ where: { userId: me.id } });
  await createSession(me.id);
  return { ok: "Your password has been updated. Sessions on other devices were signed out." };
}
