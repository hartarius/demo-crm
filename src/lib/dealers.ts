import type { PrismaClient } from "@prisma/client";
import { asciiKey, normalizeName, phoneKey } from "./normalize";
import provincesGeo from "./geo/tr-iller.json";

export { GEO_ACCURACY, accuracyMeta } from "./dealer-meta";

const GENERIC = new Set(["LTD", "STI", "SAN", "TIC", "VE", "AS", "A", "S", "OTO", "OTOMOTIV", "MUH", "MUHENDISLIK", "INS", "TURIZM", "LIMITED", "SIRKETI", "ANONIM", "DIS", "PAZ", "IC"]);

/** Name matching key: Turkish-folded words with company suffixes dropped */
export function nameTokens(s: string | null | undefined): string[] {
  return normalizeName(s ?? "").split(" ").filter((t) => t.length > 1 && !GENERIC.has(t));
}

export type MatchCandidate = { id: string; name: string; city: string | null; phones: string[]; sales: number };
export type MatchResult = { customerId: string; method: "phone" | "name"; customerName: string } | null;

/** Matches a dealer to a CRM customer: first phone (last 10 digits), then name (+ city). Skips when ambiguous. */
export function matchDealer(
  d: { name: string; title?: string | null; phone?: string | null; city?: string | null },
  customers: MatchCandidate[],
): MatchResult {
  const best = (list: MatchCandidate[]) => [...list].sort((a, b) => b.sales - a.sales)[0];
  const pk = phoneKey(d.phone);
  if (pk) {
    const hits = customers.filter((c) => c.phones.includes(pk));
    if (hits.length) {
      const b = best(hits);
      return { customerId: b.id, method: "phone", customerName: b.name };
    }
  }
  const cityKey = normalizeName(d.city ?? "");
  for (const label of [d.title, d.name]) {
    const toks = nameTokens(label);
    if (!toks.length || toks.join("").length < 5) continue;
    const key = toks.join(" ");
    const hits = customers.filter((c) => {
      const ct = nameTokens(c.name).join(" ");
      return ct === key || (toks.length >= 2 && (ct.startsWith(key + " ") || key.startsWith(ct + " ") && ct.split(" ").length >= 2));
    });
    if (!hits.length) continue;
    const sameCity = hits.filter((c) => cityKey && normalizeName(c.city ?? "").includes(cityKey));
    const pool = sameCity.length ? sameCity : hits.length === 1 ? hits : [];
    if (pool.length) {
      const b = best(pool);
      return { customerId: b.id, method: "name", customerName: b.name };
    }
  }
  return null;
}

/** Customer list for matching (with phone keys and sales count) */
export async function loadMatchCandidates(db: PrismaClient): Promise<MatchCandidate[]> {
  const rows = await db.customer.findMany({
    select: { id: true, companyName: true, erpName: true, city: true, phones: true, erpPhone: true, erpPhone2: true, erpAddress: true, _count: { select: { sales: true } } },
  });
  return rows.map((c) => ({
    id: c.id,
    name: c.erpName || c.companyName,
    city: [c.city, c.erpAddress].filter(Boolean).join(" ") || null,
    phones: [...c.phones, c.erpPhone, c.erpPhone2].map((p) => phoneKey(p)).filter((p): p is string => !!p),
    sales: c._count.sales,
  }));
}

export type SalesSummary = { count: number; total: number; last: Date | null };

/** Per-customer sales summary (returns excluded, TL) */
export async function salesSummaries(db: PrismaClient, customerIds: string[]): Promise<Map<string, SalesSummary>> {
  const map = new Map<string, SalesSummary>();
  if (!customerIds.length) return map;
  const g = await db.sale.groupBy({
    by: ["customerId"],
    where: { customerId: { in: customerIds }, isReturn: false },
    _count: { _all: true },
    _sum: { totalAmount: true },
    _max: { date: true },
  });
  for (const r of g) {
    if (!r.customerId) continue;
    map.set(r.customerId, { count: r._count._all, total: Number(r._sum.totalAmount ?? 0), last: r._max.date });
  }
  return map;
}

// --- Local province center data (no external service calls) -------------------------------------------
type IlProps = { p: number; n: string; c: [number, number] };
const FEATURES = (provincesGeo as unknown as { features: { properties: IlProps }[] }).features;
const CENTROIDS: { key: string; name: string; lat: number; lng: number }[] = FEATURES.map((f) => ({
  key: asciiKey(f.properties.n), name: f.properties.n, lat: f.properties.c[0], lng: f.properties.c[1],
}));

/** Center coordinates of a province mentioned in the query (approximate location). Null if not found. */
export function provinceCentroid(q: string): { lat: number; lng: number; display: string } | null {
  const key = asciiKey(q);
  if (!key) return null;
  const hit =
    CENTROIDS.find((c) => key.includes(c.key)) ??
    CENTROIDS.find((c) => c.key.length > 4 && key.includes(c.key.slice(0, Math.max(4, c.key.length - 2))));
  return hit ? { lat: hit.lat, lng: hit.lng, display: hit.name } : null;
}

/**
 * Address → coordinates. This demo build makes no external service calls (Nominatim etc.):
 * if a province name is found in the address, the province center is returned as an "approximate location".
 */
export async function geocodeAddress(q: string): Promise<{ lat: number; lng: number; display: string; level: "city" } | null> {
  const hit = provinceCentroid(q);
  return hit ? { ...hit, level: "city" } : null;
}

/** Dealer list + linked customer sales summary (for the page and Excel) */
export async function loadDealers(db: PrismaClient): Promise<import("./dealer-meta").DealerDTO[]> {
  const rows = await db.dealer.findMany({
    orderBy: [{ city: "asc" }, { name: "asc" }],
    include: { customer: { select: { id: true, companyName: true, erpName: true } } },
  });
  const sums = await salesSummaries(db, [...new Set(rows.map((r) => r.customerId).filter((x): x is string => !!x))]);
  return rows.map((r) => {
    const s = r.customerId ? sums.get(r.customerId) : undefined;
    return {
      id: r.id, name: r.name, title: r.title, city: r.city, district: r.district, address: r.address, phone: r.phone, contact: r.contact,
      lat: r.lat, lng: r.lng, geoAccuracy: r.geoAccuracy, mapsUrl: r.mapsUrl, notes: r.notes, active: r.active,
      customer: r.customer
        ? { id: r.customer.id, name: r.customer.erpName || r.customer.companyName, count: s?.count ?? 0, total: s?.total ?? 0, last: s?.last ? s.last.toISOString() : null }
        : null,
    };
  });
}
