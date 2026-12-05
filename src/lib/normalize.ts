/**
 * Turkish text normalization and address/tax-number helpers.
 * Used for ERP (accounting software) matching and search; pure functions.
 * The province list itself is official Turkish data and stays as is.
 */

/** Simplifies a header for comparison: "Overdue (days)" -> "OVERDUEDAYS" */
export function asciiKey(s: string): string {
  return s
    .toLocaleUpperCase("tr-TR")
    .replace(/İ/g, "I").replace(/I/g, "I").replace(/Ş/g, "S").replace(/Ğ/g, "G")
    .replace(/Ü/g, "U").replace(/Ö/g, "O").replace(/Ç/g, "C").replace(/Â/g, "A").replace(/Î/g, "I").replace(/Û/g, "U")
    .replace(/[^A-Z0-9]/g, "");
}

/** Normalizes a company title for comparison (uppercase, no punctuation, single spaces) */
export function normalizeName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[ıİ]/g, "i")
    .toUpperCase()
    .replace(/Ş/g, "S")
    .replace(/Ğ/g, "G")
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Last 10 digits of a phone (for matching), or null */
export function phoneKey(s: string | null | undefined): string | null {
  const d = (s ?? "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : null;
}

/** Tax no / TCKN: leading zeros drop when parsed as a number; pads 9-digit IDs to 10 */
export function normalizeTaxNo(v: string | number | null): string | null {
  if (v === null) return null;
  let s = typeof v === "number" ? String(Math.round(v)) : v.trim();
  s = s.replace(/\s/g, "");
  if (!s) return null;
  if (/^\d+$/.test(s) && s.length === 9) s = "0" + s;
  return s;
}

/** "05.03.2025" or an Excel serial date → that day's Istanbul noon */
export function parseTrDate(v: string | number | Date | null): Date | null | "invalid" {
  if (v === null) return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? "invalid" : v;
  if (typeof v === "number") {
    const d = new Date(Math.round((v - 25569) * 86400_000));
    return Number.isNaN(d.getTime()) ? "invalid" : new Date(`${d.toISOString().slice(0, 10)}T12:00:00+03:00`);
  }
  const m = v.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (!m) return "invalid";
  const [, dd, mm, yyyy] = m;
  const d = new Date(`${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}T12:00:00+03:00`);
  return Number.isNaN(d.getTime()) ? "invalid" : d;
}

export const PROVINCES = [
  "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Amasya", "Ankara", "Antalya", "Artvin", "Aydın", "Balıkesir", "Bilecik", "Bingöl", "Bitlis", "Bolu",
  "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli", "Diyarbakır", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep",
  "Giresun", "Gümüşhane", "Hakkari", "Hatay", "Isparta", "Mersin", "İstanbul", "İzmir", "Kars", "Kastamonu", "Kayseri", "Kırklareli", "Kırşehir",
  "Kocaeli", "Konya", "Kütahya", "Malatya", "Manisa", "Kahramanmaraş", "Mardin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Rize", "Sakarya",
  "Samsun", "Siirt", "Sinop", "Sivas", "Tekirdağ", "Tokat", "Trabzon", "Tunceli", "Şanlıurfa", "Uşak", "Van", "Yozgat", "Zonguldak", "Aksaray",
  "Bayburt", "Karaman", "Kırıkkale", "Batman", "Şırnak", "Bartın", "Ardahan", "Iğdır", "Yalova", "Karabük", "Kilis", "Osmaniye", "Düzce",
];
const PROVINCE_BY_KEY = new Map<string, string>(PROVINCES.map((p) => [asciiKey(p), p]));
for (const [alias, p] of [["AFYON", "Afyonkarahisar"], ["ICEL", "Mersin"], ["URFA", "Şanlıurfa"], ["MARAS", "Kahramanmaraş"], ["ANTEP", "Gaziantep"]] as const)
  PROVINCE_BY_KEY.set(alias, p);

/** Finds the province name by scanning an address backwards ("... SÖKE/AYDIN" -> "Aydın") */
export function cityFromAddress(addr: string | null): string | null {
  if (!addr) return null;
  const tokens = addr.split(/[\s/\\,.\-–()]+/).map(asciiKey).filter(Boolean);
  for (let i = tokens.length - 1; i >= Math.max(0, tokens.length - 4); i--) {
    const p = PROVINCE_BY_KEY.get(tokens[i]);
    if (p) return p;
  }
  return null;
}
