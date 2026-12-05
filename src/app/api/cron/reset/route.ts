import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/db";
import { resetDemoData } from "@/lib/demo/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * GET /api/cron/reset — gece sıfırlama (vercel.json cron'u her gün 03:00 UTC'de çağırır).
 * İstek `Authorization: Bearer $CRON_SECRET` başlığı taşımak zorundadır:
 *   - CRON_SECRET tanımlı değilse 503 (yapılandırma eksik),
 *   - değer uyuşmuyorsa 401 (sabit zamanlı karşılaştırma).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET tanımlı değil; sıfırlama kapalı." }, { status: 503 });
  }
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "");
  const given = m?.[1] ?? "";
  const ok =
    given.length === secret.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const counts = await resetDemoData(prisma);
  return NextResponse.json({ ok: true, reset: counts });
}
