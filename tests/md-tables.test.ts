import { test } from "node:test";
import assert from "node:assert/strict";
import { extractCharts, parseCellNumber, parseTables } from "../src/lib/md-tables";
import { parseLocaleNumber } from "../src/lib/format";

test("number parsing", () => {
  assert.equal(parseLocaleNumber("12.500,50"), 12500.5);
  assert.equal(parseLocaleNumber("1.234"), 1234);
  assert.equal(parseLocaleNumber("0.827"), 0.827);
  assert.equal(parseLocaleNumber("17.2"), 17.2);
  assert.equal(parseLocaleNumber("1,5"), 1.5);
  assert.deepEqual(parseCellNumber("**26**"), { value: 26, unit: "" });
  assert.deepEqual(parseCellNumber("7.5 s"), { value: 7.5, unit: "s" });
  assert.deepEqual(parseCellNumber("%12"), { value: 12, unit: "%" });
  assert.equal(parseCellNumber("Probably covered"), null);
});

test("table parsing and chart extraction", () => {
  const md = `## Score\n\n| Criterion | Weight | Points | Reason |\n|---|---|---|---|\n| Product fit | 35 | **26** | long text 12 |\n| Technical | 25 | **14** | text |\n| Capacity | 20 | 7 | text |\n`;
  assert.equal(parseTables(md).length, 1);
  const charts = extractCharts(md);
  assert.equal(charts.length, 1);
  assert.equal(charts[0].title, "Score");
  assert.deepEqual(charts[0].series.map((s) => s.label), ["Weight", "Points"]);
  assert.equal(charts[0].data[0].label, "Product fit");
});

test("index columns and text-only tables do not become charts", () => {
  const md = `| # | Title | Note |\n|---|---|---|\n| 1 | a | x |\n| 2 | b | y |\n| 3 | c | z |\n`;
  assert.equal(extractCharts(md).length, 0);
});
