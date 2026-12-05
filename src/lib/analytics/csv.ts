export type CsvCol = { key: string; label: string; type?: "text" | "int" | "num" | "money" | "pct" | "date" };
type Row = Record<string, string | number | null | undefined>;
const fmtDate = (v: string) => new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(v));

/** Excel'in Türkçe ayarlarıyla doğrudan açılan CSV: UTF-8 BOM, ";" ayırıcı, ondalıkta virgül */
export function toCsv(rows: Row[], cols: CsvCol[]): string {
  const esc = (s: string) => (/[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const val = (v: Row[string], c: CsvCol) => {
    if (v === null || v === undefined || v === "") return "";
    if (c.type === "date") return fmtDate(String(v));
    if (c.type && c.type !== "text") return String(Math.round(Number(v) * 10000) / 10000).replace(".", ",");
    return String(v);
  };
  return "\uFEFF" + [cols.map((c) => esc(c.label)).join(";"), ...rows.map((r) => cols.map((c) => esc(val(r[c.key], c))).join(";"))].join("\r\n");
}
