import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isOnline, PRESENCE_ONLINE_MS, PRESENCE_THROTTLE_MS } from "@/lib/presence";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GET /api/presence — admin: tüm kullanıcıların varlık durumu.
 * POST /api/presence — oturumdaki kullanıcı heartbeat / offline (yöneticiler dahil).
 * Body (JSON, isteğe bağlı): { offline?: boolean }
 * sendBeacon için text/plain JSON da kabul edilir.
 */

export async function GET() {
  const admin = await getCurrentUser();
  if (!admin) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  if (admin.role !== "ADMIN") return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });

  const rows = await prisma.user.findMany({
    select: { id: true, lastSeenAt: true, active: true },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });
  const now = Date.now();
  return NextResponse.json({
    now: new Date(now).toISOString(),
    onlineMs: PRESENCE_ONLINE_MS,
    users: rows.map((u) => ({
      id: u.id,
      lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
      online: isOnline(u.lastSeenAt, now),
      active: u.active,
    })),
  });
}

async function readOfflineFlag(req: Request): Promise<boolean> {
  const url = new URL(req.url);
  if (url.searchParams.get("offline") === "1") return true;
  const ct = req.headers.get("content-type") || "";
  if (!ct && req.method === "POST") {
    // sendBeacon sometimes omits content-type; try text body
    try {
      const text = await req.text();
      if (!text) return false;
      const j = JSON.parse(text) as { offline?: boolean };
      return !!j.offline;
    } catch {
      return false;
    }
  }
  try {
    if (ct.includes("application/json") || ct.includes("text/plain")) {
      const j = (await req.json()) as { offline?: boolean };
      return !!j.offline;
    }
  } catch {
    /* boş gövde = heartbeat */
  }
  return false;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });

  const offline = await readOfflineFlag(req);
  const now = new Date();

  if (offline) {
    // Hemen çevrim dışı: eşiğin hemen altına çek; son görülme ≈ 1,5 dk önce görünür.
    await prisma.user.update({
      where: { id: user.id },
      data: { lastSeenAt: new Date(now.getTime() - PRESENCE_ONLINE_MS - 1000) },
    });
    return NextResponse.json({ ok: true, online: false });
  }

  const existing = await prisma.user.findUnique({
    where: { id: user.id },
    select: { lastSeenAt: true },
  });
  if (
    existing?.lastSeenAt &&
    now.getTime() - existing.lastSeenAt.getTime() < PRESENCE_THROTTLE_MS
  ) {
    return NextResponse.json({
      ok: true,
      online: true,
      throttled: true,
      lastSeenAt: existing.lastSeenAt.toISOString(),
    });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastSeenAt: now },
    select: { lastSeenAt: true },
  });
  return NextResponse.json({
    ok: true,
    online: true,
    lastSeenAt: updated.lastSeenAt?.toISOString() ?? null,
  });
}

// requireAdmin import edilmiş ama GET'te getCurrentUser+rol kontrolü kullanıldı; lint için tutulmasın.
