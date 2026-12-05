const TZ = "Europe/Istanbul";

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", year: "numeric" }).format(new Date(d));
}

export function fmtDateShort(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "2-digit", day: "2-digit", year: "numeric" }).format(new Date(d));
}

export function fmtDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(d));
}

export function fmtTRY(v: number | string | null | undefined | { toString(): string }): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = typeof v === "number" ? v : Number(v.toString());
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(n);
}

export function fmtNumber(n: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
}

/** YYYY-MM-DD according to Istanbul time */
export function isoDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** "YYYY-MM-DD" -> that day's Istanbul noon (avoids day shifting) */
export function dayToDate(day: string): Date {
  return new Date(`${day}T12:00:00+03:00`);
}

/** Parses Turkish/English number spellings: "12.500,50" "12500.5" "1,5" "1.234.567,89" */
export function parseLocaleNumber(raw: string): number | null {
  let s = raw.trim().replace(/\s/g, "").replace(/[₺]|TL|TRY/gi, "");
  if (!s) return null;
  if (!/^[-+]?[\d.,]+$/.test(s)) return null;
  const hasDot = s.includes("."), hasComma = s.includes(",");
  if (hasDot && hasComma) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (hasComma) {
    if (/^[-+]?\d{1,3}(,\d{3})+$/.test(s) && !/^[-+]?0,/.test(s)) s = s.replace(/,/g, "");
    else s = s.replace(",", ".");
  } else if (hasDot) {
    if (/^[-+]?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
