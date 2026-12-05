/** Money formats usable on both client and server (no prisma import) */
const ISO: Record<string, string> = { TL: "TRY", TRY: "TRY", EUR: "EUR", EURO: "EUR", USD: "USD", GBP: "GBP" };

/** Formats an amount in its own currency (TRY/EUR/USD); currencies are never summed across each other */
export function fmtMoney(v: number | string | null | undefined | { toString(): string }, currency: string | null | undefined = "TL", digits = 2): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = typeof v === "number" ? v : Number(v.toString());
  if (!Number.isFinite(n)) return "—";
  const code = ISO[(currency ?? "TL").toUpperCase()];
  if (!code) return `${new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)} ${currency}`;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: code, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

const SYMBOL: Record<string, string> = { TRY: "₺", EUR: "€", USD: "$", GBP: "£" };
const NBSP = "\u00a0";

/** Short number: "51.1M", "12.6K". Hand-rolled so it does not depend on the ICU version (server/browser must produce the same text) */
export function fmtCompact(n: number): string {
  const a = Math.abs(n);
  const [div, suf] = a >= 1e9 ? [1e9, "B"] : a >= 1e6 ? [1e6, "M"] : a >= 1e3 ? [1e3, "K"] : [1, ""];
  const body = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(a / div);
  return `${n < 0 ? "-" : ""}${body}${suf ? NBSP + suf : ""}`;
}

/** Short amount for chart axes: "₺1.2M" */
export function fmtMoneyShort(n: number, currency = "TL"): string {
  const code = ISO[currency.toUpperCase()];
  const sym = code ? SYMBOL[code] : undefined;
  const c = fmtCompact(Math.abs(n));
  const sign = n < 0 ? "-" : "";
  return sym ? `${sign}${sym}${c}` : `${sign}${c} ${code ?? currency}`;
}

export const fmtInt = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
export const fmtNum = (n: number, d = 2) => new Intl.NumberFormat("en-US", { maximumFractionDigits: d }).format(n);
export const fmtPct = (n: number, d = 1) => new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: d }).format(n);
