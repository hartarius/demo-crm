/**
 * Finds GFM tables inside Markdown and turns the ones with numeric columns into chart-ready data.
 * Pure functions; used both on the server and in tests.
 */
import { parseLocaleNumber } from "./format";

export type ParsedTable = { heading: string | null; headers: string[]; rows: string[][] };

export type ChartSeries = { key: string; label: string };
export type ChartTable = {
  id: string;
  title: string;
  labelHeader: string;
  series: ChartSeries[];
  data: Record<string, string | number | null>[];
  kind: "bar" | "line";
  unit: Record<string, string>;
};

function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  let inCode = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") { cur += "|"; i++; continue; }
    if (ch === "`") inCode = !inCode;
    if (ch === "|" && !inCode) { cells.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

const SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

export function parseTables(md: string): ParsedTable[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const tables: ParsedTable[] = [];
  let heading: string | null = null;
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; continue; }
    if (inFence) continue;
    const h = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) { heading = stripInline(h[1]); continue; }
    if (line.includes("|") && i + 1 < lines.length && SEP.test(lines[i + 1])) {
      const headers = splitRow(line).map(stripInline);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].includes("|") && lines[j].trim() !== "") {
        const r = splitRow(lines[j]);
        while (r.length < headers.length) r.push("");
        rows.push(r.slice(0, headers.length));
        j++;
      }
      tables.push({ heading, headers, rows });
      i = j - 1;
    }
  }
  return tables;
}

export function stripInline(s: string): string {
  return s
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/(^|\W)\*(.*?)\*(?=\W|$)/g, "$1$2")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim();
}

const EMPTY = new Set(["", "—", "–", "-", "n/a", "none", "yok", "?", "no data", "erişim yok"]);
const UNIT_RE = /^(%)?\s*([-+]?[\d.,]+)\s*(%|sn|s|ms|kb|mb|gb|tl|₺|try|kg|ton|adet|gün|gun|saat|lt|l|mm|cm|m|km|puan|x)?$/i;

export function parseCellNumber(raw: string): { value: number; unit: string } | null {
  const s = stripInline(raw).replace(/\u00a0/g, " ").trim();
  const m = UNIT_RE.exec(s);
  if (!m) return null;
  const v = parseLocaleNumber(m[2]);
  if (v === null) return null;
  return { value: v, unit: (m[1] || m[3] || "").toLowerCase() };
}

function isEmptyCell(raw: string) {
  return EMPTY.has(stripInline(raw).toLocaleLowerCase("tr-TR"));
}

const INDEX_HEADERS = new Set(["#", "no", "no.", "row", "sıra", "sira", "id", "nr"]);

function isIndexColumn(header: string, values: (number | null)[]) {
  if (INDEX_HEADERS.has(header.toLocaleLowerCase("tr-TR"))) return true;
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length < 2) return false;
  return nums.every((v, i) => v === i + 1);
}

export function tableToChart(t: ParsedTable, index: number): ChartTable | null {
  if (t.rows.length < 2 || t.headers.length < 2) return null;
  const cols = t.headers.length;
  const numericCols: number[] = [];
  const indexCols: number[] = [];
  const units: Record<string, string> = {};
  const parsed: ({ value: number; unit: string } | null)[][] = t.rows.map((r) => r.map(parseCellNumber));

  for (let c = 0; c < cols; c++) {
    const nonEmpty = t.rows.filter((r) => !isEmptyCell(r[c]));
    if (nonEmpty.length < 2) continue;
    const numeric = t.rows.filter((r, ri) => !isEmptyCell(r[c]) && parsed[ri][c] !== null);
    if (numeric.length / nonEmpty.length < 0.8) continue;
    const vals = parsed.map((r) => r[c]?.value ?? null);
    if (isIndexColumn(t.headers[c], vals)) { indexCols.push(c); continue; }
    numericCols.push(c);
    const u = parsed.find((r) => r[c]?.unit)?.[c]?.unit;
    if (u) units[`s${c}`] = u;
  }
  if (numericCols.length === 0) return null;

  // Label column: a non-numeric column with the most distinct values
  let textCols = [...Array(cols).keys()].filter((c) => !numericCols.includes(c) && !indexCols.includes(c));
  if (textCols.length === 0) textCols = indexCols;
  let labelCol = -1;
  let best = -1;
  const distinctOf = (c: number) => new Set(t.rows.map((r) => stripInline(r[c]))).size;
  const maxDistinct = Math.max(0, ...textCols.map(distinctOf));
  for (const c of textCols) {
    // prefer the first (leftmost) column close to the most distinct values
    if (distinctOf(c) >= maxDistinct * 0.85) { labelCol = c; best = distinctOf(c); break; }
  }
  // If labels still repeat, add a second varying column (e.g. desktop/mobile)
  const extraCols: number[] = [];
  if (labelCol >= 0 && best < t.rows.length) {
    for (const c of textCols) {
      if (c === labelCol) continue;
      const combo = new Set(t.rows.map((r) => `${stripInline(r[labelCol])}|${stripInline(r[c])}`)).size;
      if (combo > best) { extraCols.push(c); break; }
    }
  }

  const data = t.rows.slice(0, 60).map((r, ri) => {
    let label = labelCol >= 0 ? stripInline(r[labelCol]) : `#${ri + 1}`;
    if (extraCols.length) label += " · " + extraCols.map((c) => stripInline(r[c])).join(" · ");
    if (label.length > 60) label = label.slice(0, 57) + "…";
    const row: Record<string, string | number | null> = { label };
    for (const c of numericCols) row[`s${c}`] = parsed[ri][c]?.value ?? null;
    return row;
  });

  const labels = data.map((d) => String(d.label));
  const looksTemporal = labels.every((l) => /^\d{1,4}[./-]\d{1,2}([./-]\d{1,4})?/.test(l) || /^(\d{4})$/.test(l));

  return {
    id: `table-${index + 1}`,
    title: t.heading ? t.heading : `Table ${index + 1}`,
    labelHeader: labelCol >= 0 ? t.headers[labelCol] : "Row",
    series: numericCols.map((c) => ({ key: `s${c}`, label: t.headers[c] || `Column ${c + 1}` })),
    data,
    kind: looksTemporal ? "line" : "bar",
    unit: units,
  };
}

export function extractCharts(md: string): ChartTable[] {
  return parseTables(md)
    .map((t, i) => tableToChart(t, i))
    .filter((c): c is ChartTable => c !== null);
}
