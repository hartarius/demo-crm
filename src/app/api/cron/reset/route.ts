import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/db";
import { resetDemoData } from "@/lib/demo/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/cron/reset — nightly reset (the vercel.json cron calls it every day at 03:00 UTC).
 * The request must carry an `Authorization: Bearer $CRON_SECRET` header:
 *   - CRON_SECRET not defined → 503 (missing configuration),
 *   - value mismatch → 401 (constant-time comparison).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not defined; the reset is disabled." }, { status: 503 });
  }
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "");
  const given = m?.[1] ?? "";
  const ok =
    given.length === secret.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const counts = await resetDemoData(prisma);
  return NextResponse.json({ ok: true, reset: counts });
}
