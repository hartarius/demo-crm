import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { randomToken, sha256 } from "./crypto";

export const SESSION_COOKIE = "demo_session";
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 14);

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export function passwordProblem(pw: string): string | null {
  if (pw.length < 10) return "Password must be at least 10 characters.";
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(pw) || !/\d/.test(pw)) return "Password must contain at least one letter and one digit.";
  return null;
}

function cookieSecure() {
  if (process.env.COOKIE_SECURE === "false") return false;
  return process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true";
}

export async function createSession(userId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  const ua = (await headers()).get("user-agent")?.slice(0, 250) ?? null;
  await prisma.session.create({ data: { id: sha256(token), userId, expiresAt, userAgent: ua } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export type CurrentUser = { id: string; name: string; email: string; role: "ADMIN" | "MANAGER" };

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;
  const { id, name, email, role } = session.user;
  return { id, name, email, role };
});

export async function requireUser(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}

export async function isAdminUser(): Promise<boolean> {
  return (await getCurrentUser())?.role === "ADMIN";
}

export async function requireAdmin(): Promise<CurrentUser> {
  const u = await requireUser();
  if (u.role !== "ADMIN") forbidden();
  return u;
}

// --- Persistent login attempt limiter (DB-backed; survives restarts) ---
// 10 failed attempts (email|ip) within 15 min → 15 min temporary block. No permanent lock.
const WINDOW = 15 * 60_000;
const MAX = 10;
const BLOCK = 15 * 60_000;

export async function loginBlocked(key: string): Promise<boolean> {
  try {
    const a = await prisma.loginAttempt.findUnique({ where: { key } });
    if (!a) return false;
    const now = Date.now();
    if (a.blockedUntil && a.blockedUntil.getTime() > now) return true;
    if (now - a.firstAt.getTime() > WINDOW && (!a.blockedUntil || a.blockedUntil.getTime() <= now)) {
      await prisma.loginAttempt.delete({ where: { key } }).catch(() => {});
    }
    return false;
  } catch { return false; }
}
export async function loginFailed(key: string) {
  try {
    const now = new Date();
    const a = await prisma.loginAttempt.findUnique({ where: { key } });
    if (!a || now.getTime() - a.firstAt.getTime() > WINDOW) {
      await prisma.loginAttempt.upsert({ where: { key }, create: { key, count: 1, firstAt: now }, update: { count: 1, firstAt: now, blockedUntil: null } });
      return;
    }
    const count = a.count + 1;
    await prisma.loginAttempt.update({ where: { key }, data: { count, blockedUntil: count >= MAX ? new Date(now.getTime() + BLOCK) : null } });
    // clean up old records
    await prisma.loginAttempt.deleteMany({ where: { firstAt: { lt: new Date(now.getTime() - 24 * 3600_000) } } });
  } catch { /* limiter errors must not block login */ }
}
export async function loginSucceeded(key: string) {
  await prisma.loginAttempt.delete({ where: { key } }).catch(() => {});
}
