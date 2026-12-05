/** ERP listeleri için ortak yardımcılar (sayfalama, sıralama, para birimi biçimi) */
import type { ErpKind } from "@prisma/client";
import { prisma } from "./db";
import { normalizeName } from "./normalize";

export type SP = Record<string, string | undefined>;
export const PAGE_SIZE = 50;

/** Mevcut sorgu parametrelerini koruyup bazılarını değiştirerek bağlantı üretir */
export function hrefWith(path: string, sp: SP, over: Record<string, string | null | undefined>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...sp, ...over })) if (v !== undefined && v !== null && v !== "") u.set(k, v);
  const s = u.toString();
  return s ? `${path}?${s}` : path;
}

export function pageOf(sp: SP): number {
  const n = Number(sp.sayfa ?? 1);
  return Number.isInteger(n) && n > 0 ? Math.min(n, 10_000) : 1;
}

export { fmtMoney } from "./money";

/** Türkçe karakterden bağımsız arama anahtarı (erpKey içindeki "ad:" bölümüyle eşleşir) */
export function searchKey(q: string): string {
  return normalizeName(q);
}

export async function lastImports(kinds: ErpKind[]) {
  const rows = await Promise.all(
    kinds.map((kind) => prisma.erpImport.findFirst({ where: { kind }, orderBy: { createdAt: "desc" }, select: { kind: true, createdAt: true, fileName: true, reportDate: true } })),
  );
  return rows.filter((r): r is NonNullable<typeof r> => !!r);
}
