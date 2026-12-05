import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyProduct, FAMILY, UNKNOWN_BRAND } from "../src/lib/analytics/product-families";
import { monthsBetween, resolveCurrency, resolvePeriod } from "../src/lib/analytics/period";
import { toCsv } from "../src/lib/analytics/csv";
import { fmtCompact, fmtMoneyShort } from "../src/lib/money";

test("product families and vehicle brand/model mapping", () => {
  const a = classifyProduct("Roof Rack System Fiat Doblo");
  assert.equal(a.family, FAMILY.RACK); assert.equal(a.brand, "Fiat"); assert.equal(a.model, "Doblo");
  assert.equal(classifyProduct("Roof Rack System Ford Transit").brand, "Ford");
  assert.equal(classifyProduct("Roof Rack System Renault Kangoo (Domestic)").sub, "Domestic");
  assert.equal(classifyProduct("Roof Rack System Fiat Doblo (Imported)").sub, "Imported");
  assert.equal(classifyProduct("FIAT DOBLO 2023").family, FAMILY.RACK); // vehicle name only → roof rack
  assert.equal(classifyProduct("Bike Carrier 3-Bike").family, FAMILY.CARRIER);
  assert.equal(classifyProduct("Bike Carrier 3-Bike").sub, "Bike carrier");
  assert.equal(classifyProduct("Cargo Box 420L").sub, "Cargo box");
  assert.equal(classifyProduct("Custom Build Carrier").sub, "Custom build");
  assert.equal(classifyProduct("Cargo Box Cover").family, FAMILY.COVER); // cover beats carrier
  assert.equal(classifyProduct("Hitch Accessory").family, FAMILY.HITCH);
  assert.equal(classifyProduct("Fitting Kit").family, FAMILY.PART);
  assert.equal(classifyProduct("Fitting Kit").sub, "Locks & fittings");
  assert.equal(classifyProduct("Lock Set").family, FAMILY.PART);
  assert.equal(classifyProduct("LED Lighting Set").sub, "Lighting & electrical");
  assert.equal(classifyProduct("Installation Service").family, FAMILY.SERVICE);
  assert.equal(classifyProduct("Installation Service").sub, "Installation");
  assert.equal(classifyProduct("Shipping").family, FAMILY.SERVICE);
  assert.equal(classifyProduct("XYZ").family, FAMILY.OTHER);
  assert.equal(classifyProduct("Roof Rack System (Bulk)").brand, UNKNOWN_BRAND);
});

test("periods follow Istanbul days and previous-period comparison", () => {
  const now = new Date("2026-10-30T09:00:00Z");
  const y = resolvePeriod({ period: "1y" }, now);
  assert.equal(y.fromDay, "2025-10-31"); assert.equal(y.toDay, "2026-10-30");
  assert.equal(y.from.toISOString(), "2025-10-30T21:00:00.000Z");
  const d30 = resolvePeriod({ period: "30d" }, now);
  assert.equal(d30.days, 30); assert.equal(d30.fromDay, "2026-10-01");
  assert.equal(d30.prevTo.toISOString(), new Date("2026-09-30T23:59:59.999+03:00").toISOString());
  const g = resolvePeriod({ period: "lastyear" }, now);
  assert.equal(g.fromDay, "2025-01-01"); assert.equal(g.toDay, "2025-12-31");
  assert.equal(g.prevFrom.toISOString(), new Date("2024-01-01T00:00:00+03:00").toISOString());
  const b = resolvePeriod({ period: "thisyear" }, now);
  assert.equal(b.fromDay, "2026-01-01"); assert.equal(b.prevTo.toISOString(), new Date("2025-10-30T23:59:59.999+03:00").toISOString());
  const o = resolvePeriod({ period: "custom", from: "2025-03-31", to: "2025-03-01" }, now);
  assert.equal(o.fromDay, "2025-03-01"); assert.equal(o.toDay, "2025-03-31"); assert.equal(o.days, 31);
  assert.equal(resolvePeriod({ period: "custom" }, now).key, "1y");
  assert.equal(resolvePeriod({ period: "zzz" }, now).key, "1y");
  // a new day starts after midnight in Istanbul
  assert.equal(resolvePeriod({ period: "30d" }, new Date("2026-10-30T22:30:00Z")).toDay, "2026-10-31");
});

test("currency selection and month list", () => {
  assert.equal(resolveCurrency("eur", ["TL", "EUR"]), "EUR");
  assert.equal(resolveCurrency("USD", ["TL", "EUR"]), "TL");
  assert.equal(resolveCurrency(undefined, ["EUR"]), "EUR");
  assert.deepEqual(monthsBetween("2025-11-15", "2026-02-01"), ["2025-11", "2025-12", "2026-01", "2026-02"]);
});

test("CSV: BOM, comma separator, dot decimals, escaping", () => {
  const csv = toCsv([{ a: 'Jon; "x"', b: 1234.5, c: "2026-03-05T09:00:00Z" }, { a: "Plain", b: null, c: null }], [
    { key: "a", label: "Customer" }, { key: "b", label: "Revenue", type: "money" }, { key: "c", label: "Date", type: "date" },
  ]);
  assert.ok(csv.startsWith("\uFEFF"));
  const lines = csv.slice(1).split("\r\n");
  assert.equal(lines[0], "Customer,Revenue,Date");
  assert.equal(lines[1], '"Jon; ""x""",1234.5,03/05/2026');
  assert.equal(lines[2], "Plain,,");
});

test("short money format is ICU-independent (server = browser)", () => {
  assert.equal(fmtCompact(51_122_948), "51.1\u00a0M");
  assert.equal(fmtCompact(12_617), "12.6\u00a0K");
  assert.equal(fmtCompact(950), "950");
  assert.equal(fmtMoneyShort(51_122_948, "TL"), "₺51.1\u00a0M");
  assert.equal(fmtMoneyShort(-2_500, "EUR"), "-€2.5\u00a0K");
  assert.equal(fmtMoneyShort(0, "TL"), "₺0");
});
