import { test } from "node:test";
import assert from "node:assert/strict";
import { extractCharts, parseCellNumber, parseTables } from "../src/lib/md-tables";
import { parseLocaleNumber } from "../src/lib/format";

test("sayı çözümleme", () => {
  assert.equal(parseLocaleNumber("12.500,50"), 12500.5);
  assert.equal(parseLocaleNumber("1.234"), 1234);
  assert.equal(parseLocaleNumber("0.827"), 0.827);
  assert.equal(parseLocaleNumber("17.2"), 17.2);
  assert.equal(parseLocaleNumber("1,5"), 1.5);
  assert.deepEqual(parseCellNumber("**26**"), { value: 26, unit: "" });
  assert.deepEqual(parseCellNumber("7.5 sn"), { value: 7.5, unit: "sn" });
  assert.deepEqual(parseCellNumber("%12"), { value: 12, unit: "%" });
  assert.equal(parseCellNumber("Muhtemelen karşılanır"), null);
});

test("tablo ayrıştırma ve grafik", () => {
  const md = `## Skor\n\n| Kriter | Ağırlık | Puan | Gerekçe |\n|---|---|---|---|\n| Ürün uyumu | 35 | **26** | uzun metin 12 |\n| Teknik | 25 | **14** | metin |\n| Kapasite | 20 | 7 | metin |\n`;
  assert.equal(parseTables(md).length, 1);
  const charts = extractCharts(md);
  assert.equal(charts.length, 1);
  assert.equal(charts[0].title, "Skor");
  assert.deepEqual(charts[0].series.map((s) => s.label), ["Ağırlık", "Puan"]);
  assert.equal(charts[0].data[0].label, "Ürün uyumu");
});

test("sıra sütunu ve metin tablosu grafiğe dönmez", () => {
  const md = `| # | Başlık | Not |\n|---|---|---|\n| 1 | a | x |\n| 2 | b | y |\n| 3 | c | z |\n`;
  assert.equal(extractCharts(md).length, 0);
});
