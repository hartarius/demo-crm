/**
 * Sales analytics – aggregated in SQL (indexes: Sale[date], [currency,date], [customerId,date], [city]; SaleItem[productName]).
 * Revenue = net amount excluding VAT. Currencies are never summed: every query runs on a single currency.
 * Documents no longer present in the ERP (erpMissingSince set) are excluded.
 */
import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { classifyProduct, FAMILY, type ProductClass } from "./product-families";
import { fmtCompact } from "../money";

export type SalesFilter = { currency: string; from: Date; to: Date };

const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(typeof v === "bigint" ? v : String(v)));
const where = (f: SalesFilter) => Prisma.sql`s."erpMissingSince" IS NULL AND s."currency" = ${f.currency} AND s."date" >= ${f.from} AND s."date" <= ${f.to}`;
const MONTH = Prisma.sql`to_char(s."date" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Istanbul', 'YYYY-MM')`;
const DAYSQL = Prisma.sql`(s."date" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Istanbul')::date`;
/** Unmatched customers count as separate customers under their raw name */
export const CUSTOMER_KEY = Prisma.sql`COALESCE(s."customerId", 'name:' || lower(regexp_replace(trim(s."customerName"), '\\s+', ' ', 'g')))`;
const PRODUCT = Prisma.sql`regexp_replace(trim(i."productName"), '\\s+', ' ', 'g')`;

export async function saleCurrencies(): Promise<{ currency: string; count: number }[]> {
  const rows = await prisma.$queryRaw<{ currency: string; n: bigint }[]>`SELECT "currency", count(*) AS n FROM "Sale" WHERE "erpMissingSince" IS NULL GROUP BY 1 ORDER BY 2 DESC`;
  return rows.map((r) => ({ currency: r.currency, count: num(r.n) }));
}

export async function salesRange(): Promise<{ min: Date | null; max: Date | null; count: number }> {
  const [r] = await prisma.$queryRaw<{ min: Date | null; max: Date | null; n: bigint }[]>`SELECT min("date") AS min, max("date") AS max, count(*) AS n FROM "Sale" WHERE "erpMissingSince" IS NULL`;
  return { min: r?.min ?? null, max: r?.max ?? null, count: num(r?.n) };
}

export type Kpis = { revenue: number; invoices: number; customers: number; avgInvoice: number; gross: number; vat: number };
export async function kpis(f: SalesFilter): Promise<Kpis> {
  const [r] = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT COALESCE(sum(s."netAmount"),0) AS revenue, count(*) AS invoices, count(DISTINCT ${CUSTOMER_KEY}) AS customers,
           COALESCE(avg(s."netAmount"),0) AS avg, COALESCE(sum(s."totalAmount"),0) AS gross, COALESCE(sum(s."vatAmount"),0) AS vat
    FROM "Sale" s WHERE ${where(f)}`;
  return { revenue: num(r.revenue), invoices: num(r.invoices), customers: num(r.customers), avgInvoice: num(r.avg), gross: num(r.gross), vat: num(r.vat) };
}

export type MonthRow = { month: string; invoices: number; revenue: number; customers: number };
export async function monthly(f: SalesFilter, customerKey?: string): Promise<MonthRow[]> {
  const extra = customerKey ? Prisma.sql`AND ${CUSTOMER_KEY} = ${customerKey}` : Prisma.empty;
  const rows = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT ${MONTH} AS month, count(*) AS invoices, COALESCE(sum(s."netAmount"),0) AS revenue, count(DISTINCT ${CUSTOMER_KEY}) AS customers
    FROM "Sale" s WHERE ${where(f)} ${extra} GROUP BY 1 ORDER BY 1`;
  return rows.map((r) => ({ month: String(r.month), invoices: num(r.invoices), revenue: num(r.revenue), customers: num(r.customers) }));
}

// --- Products -------------------------------------------------------------------------------------

export type ProductMonthRow = { name: string; category: string | null; month: string; qty: number; revenue: number; invoices: number; lines: number };
/** Product name × category × month (≈ a few thousand rows). Family classification happens in JS, at query time. */
export async function productMonthly(f: SalesFilter, customerKey?: string): Promise<ProductMonthRow[]> {
  const extra = customerKey ? Prisma.sql`AND ${CUSTOMER_KEY} = ${customerKey}` : Prisma.empty;
  const rows = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT ${PRODUCT} AS name, i."category" AS category, ${MONTH} AS month,
           COALESCE(sum(i."quantity"),0) AS qty, COALESCE(sum(i."netAmount"),0) AS revenue, count(DISTINCT i."saleId") AS invoices, count(*) AS lines
    FROM "SaleItem" i JOIN "Sale" s ON s."id" = i."saleId"
    WHERE ${where(f)} ${extra}
    GROUP BY 1, 2, 3`;
  return rows.map((r) => ({ name: String(r.name), category: (r.category as string | null) ?? null, month: String(r.month), qty: num(r.qty), revenue: num(r.revenue), invoices: num(r.invoices), lines: num(r.lines) }));
}

export type ProductRow = { name: string; category: string | null; cls: ProductClass; qty: number; revenue: number; invoices: number; lines: number; months: Record<string, { qty: number; revenue: number }> };
/** Merges the same product name (including different category spellings) into one row */
export function aggregateProducts(rows: ProductMonthRow[]): ProductRow[] {
  const map = new Map<string, ProductRow>();
  for (const r of rows) {
    let p = map.get(r.name);
    if (!p) map.set(r.name, (p = { name: r.name, category: r.category, cls: classifyProduct(r.name, r.category), qty: 0, revenue: 0, invoices: 0, lines: 0, months: {} }));
    if (!p.category && r.category) { p.category = r.category; p.cls = classifyProduct(r.name, r.category); }
    p.qty += r.qty; p.revenue += r.revenue; p.invoices += r.invoices; p.lines += r.lines;
    const m = (p.months[r.month] ??= { qty: 0, revenue: 0 });
    m.qty += r.qty; m.revenue += r.revenue;
  }
  return [...map.values()];
}
export const isService = (p: { cls: ProductClass }) => p.cls.family === FAMILY.SERVICE;

export type GroupRow = { key: string; qty: number; revenue: number; invoices: number; products: number };
export function groupBy(rows: ProductRow[], keyOf: (p: ProductRow) => string | null): GroupRow[] {
  const m = new Map<string, GroupRow>();
  for (const p of rows) {
    const k = keyOf(p);
    if (!k) continue;
    const g = m.get(k) ?? { key: k, qty: 0, revenue: 0, invoices: 0, products: 0 };
    g.qty += p.qty; g.revenue += p.revenue; g.invoices += p.invoices; g.products += 1;
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue);
}

// --- Customers ----------------------------------------------------------------------------------

export type CustomerRow = {
  key: string; customerId: string | null; name: string; city: string | null; segment: string | null;
  invoices: number; revenue: number; first: Date; last: Date; activeMonths: number; activeDays: number;
};
async function customerQuery(cond: Prisma.Sql): Promise<CustomerRow[]> {
  const rows = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT ${CUSTOMER_KEY} AS key, max(s."customerId") AS "customerId",
           COALESCE(max(c."companyName"), (array_agg(s."customerName" ORDER BY s."date" DESC))[1]) AS name,
           (array_agg(s."city" ORDER BY s."date" DESC) FILTER (WHERE s."city" IS NOT NULL))[1] AS city,
           (array_agg(s."class1" ORDER BY s."date" DESC) FILTER (WHERE s."class1" IS NOT NULL AND s."class1" <> ''))[1] AS segment,
           count(*) AS invoices, COALESCE(sum(s."netAmount"),0) AS revenue, min(s."date") AS first, max(s."date") AS last,
           count(DISTINCT ${MONTH}) AS months, count(DISTINCT ${DAYSQL}) AS days
    FROM "Sale" s LEFT JOIN "Customer" c ON c."id" = s."customerId"
    WHERE ${cond} GROUP BY 1`;
  return rows.map((r) => ({
    key: String(r.key), customerId: (r.customerId as string | null) ?? null, name: String(r.name ?? "—"), city: (r.city as string | null) ?? null, segment: (r.segment as string | null) ?? null,
    invoices: num(r.invoices), revenue: num(r.revenue), first: r.first as Date, last: r.last as Date, activeMonths: num(r.months), activeDays: num(r.days),
  }));
}
export const customerRows = (f: SalesFilter, customerKey?: string) =>
  customerQuery(customerKey ? Prisma.sql`${where(f)} AND ${CUSTOMER_KEY} = ${customerKey}` : where(f));
/** All time (selected currency) – for the regular/lost customer calculations */
export const customerRowsAllTime = (currency: string, until: Date, customerKey?: string) =>
  customerQuery(Prisma.sql`s."erpMissingSince" IS NULL AND s."currency" = ${currency} AND s."date" <= ${until} ${customerKey ? Prisma.sql`AND ${CUSTOMER_KEY} = ${customerKey}` : Prisma.empty}`);

/** A customer's latest invoices in the period */
export async function customerInvoices(f: SalesFilter, customerKey: string, take = 15) {
  const ids = await prisma.$queryRaw<{ id: string }[]>`SELECT s."id" FROM "Sale" s WHERE ${where(f)} AND ${CUSTOMER_KEY} = ${customerKey} ORDER BY s."date" DESC LIMIT ${take}`;
  if (!ids.length) return [];
  return prisma.sale.findMany({ where: { id: { in: ids.map((r) => r.id) } }, orderBy: { date: "desc" }, select: { id: true, date: true, documentNo: true, netAmount: true, totalAmount: true, _count: { select: { items: true } } } });
}

/** Average purchase interval (days): mean of the distinct purchase days */
export const avgInterval = (c: Pick<CustomerRow, "first" | "last" | "activeDays">) =>
  c.activeDays > 1 ? (c.last.getTime() - c.first.getTime()) / 86_400_000 / (c.activeDays - 1) : null;

export const REGULAR_MIN_INVOICES = 3;
export const REGULAR_MIN_MONTHS = 3;
/** A customer with at least 3 invoices and purchases in at least 3 distinct months is "regular" */
export const isRegular = (c: CustomerRow) => c.invoices >= REGULAR_MIN_INVOICES && c.activeMonths >= REGULAR_MIN_MONTHS;
/**
 * Lost customer: purchased on at least 3 distinct days in the past, with an average interval ≤ 120 days,
 * and no purchase for max(90 days, 2.5 × average interval) since the last one.
 */
export function lostInfo(c: CustomerRow, asOf: Date): { lost: boolean; interval: number | null; daysSince: number } {
  const interval = avgInterval(c);
  const daysSince = Math.floor((asOf.getTime() - c.last.getTime()) / 86_400_000);
  const lost = c.activeDays >= 3 && interval !== null && interval <= 120 && daysSince > Math.max(90, 2.5 * interval);
  return { lost, interval, daysSince };
}

export async function customerSegments(f: SalesFilter): Promise<{ segment: string; invoices: number; revenue: number; customers: number }[]> {
  const rows = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT COALESCE(NULLIF(s."class1", ''), 'Uncategorized') AS segment, count(*) AS invoices, COALESCE(sum(s."netAmount"),0) AS revenue, count(DISTINCT ${CUSTOMER_KEY}) AS customers
    FROM "Sale" s WHERE ${where(f)} GROUP BY 1 ORDER BY 3 DESC`;
  return rows.map((r) => ({ segment: String(r.segment), invoices: num(r.invoices), revenue: num(r.revenue), customers: num(r.customers) }));
}

// --- Faturalar -----------------------------------------------------------------------------------

export const INVOICE_BUCKETS = [1000, 2500, 5000, 10000, 25000, 50000, 100000];
export async function invoiceBuckets(f: SalesFilter): Promise<{ bucket: number; invoices: number; revenue: number }[]> {
  const rows = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT width_bucket(COALESCE(s."netAmount",0), ${INVOICE_BUCKETS}::numeric[]) AS b, count(*) AS invoices, COALESCE(sum(s."netAmount"),0) AS revenue
    FROM "Sale" s WHERE ${where(f)} GROUP BY 1 ORDER BY 1`;
  const by = new Map(rows.map((r) => [num(r.b), r]));
  return Array.from({ length: INVOICE_BUCKETS.length + 1 }, (_, b) => ({ bucket: b, invoices: num(by.get(b)?.invoices), revenue: num(by.get(b)?.revenue) }));
}
export function bucketLabel(b: number): string {
  const f = fmtCompact;
  if (b === 0) return `< ${f(INVOICE_BUCKETS[0])}`;
  if (b >= INVOICE_BUCKETS.length) return `≥ ${f(INVOICE_BUCKETS[INVOICE_BUCKETS.length - 1])}`;
  return `${f(INVOICE_BUCKETS[b - 1])} – ${f(INVOICE_BUCKETS[b])}`;
}

export async function largestInvoices(f: SalesFilter, take = 10) {
  return prisma.sale.findMany({
    where: { erpMissingSince: null, currency: f.currency, date: { gte: f.from, lte: f.to } },
    orderBy: [{ netAmount: { sort: "desc", nulls: "last" } }], take,
    select: { id: true, date: true, documentNo: true, customerName: true, customerId: true, city: true, netAmount: true, totalAmount: true, _count: { select: { items: true } } },
  });
}

// --- Regions ------------------------------------------------------------------------------------

export async function cityRows(f: SalesFilter): Promise<{ city: string | null; invoices: number; revenue: number; customers: number }[]> {
  const rows = await prisma.$queryRaw<Record<string, unknown>[]>`
    SELECT s."city" AS city, count(*) AS invoices, COALESCE(sum(s."netAmount"),0) AS revenue, count(DISTINCT ${CUSTOMER_KEY}) AS customers
    FROM "Sale" s WHERE ${where(f)} GROUP BY 1 ORDER BY 3 DESC`;
  return rows.map((r) => ({ city: (r.city as string | null) ?? null, invoices: num(r.invoices), revenue: num(r.revenue), customers: num(r.customers) }));
}

export async function lastSaleImport() {
  return prisma.erpImport.findFirst({ where: { kind: "SATIS" }, orderBy: { createdAt: "desc" }, select: { createdAt: true, fileName: true } });
}
