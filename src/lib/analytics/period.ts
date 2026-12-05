/** Analizler: dönem (tarih aralığı) ve para birimi seçimi – saf fonksiyonlar (test edilebilir) */
import { isoDay } from "../format";

export const PERIODS = [
  { key: "30g", label: "Son 30 gün" },
  { key: "3a", label: "Son 3 ay" },
  { key: "6a", label: "Son 6 ay" },
  { key: "1y", label: "Son 1 yıl" },
  { key: "buyil", label: "Bu yıl" },
  { key: "gecenyil", label: "Geçen yıl" },
  { key: "ozel", label: "Özel aralık" },
] as const;
export type PeriodKey = (typeof PERIODS)[number]["key"];
export const DEFAULT_PERIOD: PeriodKey = "1y";

export type Period = {
  key: PeriodKey;
  label: string;
  fromDay: string; // YYYY-MM-DD (İstanbul)
  toDay: string;
  from: Date; // gün başı 00:00 +03:00
  to: Date; // gün sonu 23:59:59.999 +03:00
  prevFrom: Date; // karşılaştırma: hemen önceki eşit uzunlukta dönem
  prevTo: Date;
  days: number;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const start = (d: string) => new Date(`${d}T00:00:00+03:00`);
const end = (d: string) => new Date(`${d}T23:59:59.999+03:00`);
function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1, 12));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0, 12)).getUTCDate();
  t.setUTCDate(Math.min(d, last));
  return t.toISOString().slice(0, 10);
}
const fmt = (day: string) => day.split("-").reverse().join(".");

export function resolvePeriod(sp: { donem?: string; baslangic?: string; bitis?: string }, now = new Date()): Period {
  const today = isoDay(now);
  let key = (PERIODS.some((p) => p.key === sp.donem) ? sp.donem : DEFAULT_PERIOD) as PeriodKey;
  let fromDay: string, toDay = today;
  switch (key) {
    case "30g": fromDay = addDays(today, -29); break;
    case "3a": fromDay = addDays(addMonths(today, -3), 1); break;
    case "6a": fromDay = addDays(addMonths(today, -6), 1); break;
    case "buyil": fromDay = `${today.slice(0, 4)}-01-01`; break;
    case "gecenyil": { const y = Number(today.slice(0, 4)) - 1; fromDay = `${y}-01-01`; toDay = `${y}-12-31`; break; }
    case "ozel": {
      const a = sp.baslangic && DAY.test(sp.baslangic) ? sp.baslangic : null;
      const b = sp.bitis && DAY.test(sp.bitis) ? sp.bitis : null;
      if (!a && !b) { key = DEFAULT_PERIOD; fromDay = addDays(addMonths(today, -12), 1); break; }
      fromDay = a ?? "2000-01-01";
      toDay = b ?? today;
      if (fromDay > toDay) [fromDay, toDay] = [toDay, fromDay];
      break;
    }
    default: fromDay = addDays(addMonths(today, -12), 1);
  }
  const days = Math.round((start(toDay).getTime() - start(fromDay).getTime()) / 86_400_000) + 1;
  const prevToDay = addDays(fromDay, -1);
  const prevFromDay = key === "gecenyil" || key === "buyil" ? addDays(addMonths(fromDay, -12), 0) : addDays(prevToDay, -(days - 1));
  const label = key === "ozel" ? `${fmt(fromDay)} – ${fmt(toDay)}` : `${PERIODS.find((p) => p.key === key)!.label} (${fmt(fromDay)} – ${fmt(toDay)})`;
  return {
    key, label, fromDay, toDay, days,
    from: start(fromDay), to: end(toDay),
    prevFrom: start(prevFromDay), prevTo: end(key === "buyil" ? addMonths(toDay, -12) : prevToDay),
  };
}

/** Para birimi: URL'deki ?para= değeri mevcut para birimlerinden biri değilse TL (yoksa ilk mevcut) */
export function resolveCurrency(raw: string | undefined, available: string[]): string {
  const want = (raw ?? "").trim().toUpperCase();
  if (want && available.includes(want)) return want;
  return available.includes("TL") ? "TL" : available[0] ?? "TL";
}

/** "2026-03" → "Mar 2026" */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("tr-TR", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)));
}

/** Dönemdeki tüm ayları (boş aylar dahil) sırayla verir */
export function monthsBetween(fromDay: string, toDay: string): string[] {
  const out: string[] = [];
  let [y, m] = fromDay.split("-").map(Number);
  const [ty, tm] = toDay.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (++m > 12) { m = 1; y++; }
    if (out.length > 600) break;
  }
  return out;
}
