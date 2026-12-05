/** Shared helpers for ERP list pages (pagination, sorting, money formatting) */
import type { ErpKind } from "@prisma/client";
import { prisma } from "./db";
import { normalizeName } from "./normalize";

export type SP = Record<string, string | undefined>;
export const PAGE_SIZE = 50;

/** Builds a link that keeps the current query params and overrides some of them */
export function hrefWith(path: string, sp: SP, over: Record<string, string | null | undefined>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...sp, ...over })) if (v !== undefined && v !== null && v !== "") u.set(k, v);
  const s = u.toString();
  return s ? `${path}?${s}` : path;
}

export function pageOf(sp: SP): number {
  const n = Number(sp.page ?? 1);
  return Number.isInteger(n) && n > 0 ? Math.min(n, 10_000) : 1;
}

export { fmtMoney } from "./money";

/** Locale-independent search key (matches the "name:" part inside erpKey) */
export function searchKey(q: string): string {
  return normalizeName(q);
}

export async function lastImports(kinds: ErpKind[]) {
  const rows = await Promise.all(
    kinds.map((kind) => prisma.erpImport.findFirst({ where: { kind }, orderBy: { createdAt: "desc" }, select: { kind: true, createdAt: true, fileName: true, reportDate: true } })),
  );
  return rows.filter((r): r is NonNullable<typeof r> => !!r);
}
