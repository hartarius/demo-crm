import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyProduct, FAMILY, UNKNOWN_BRAND } from "../src/lib/analytics/product-families";
import { monthsBetween, resolveCurrency, resolvePeriod } from "../src/lib/analytics/period";
import { toCsv } from "../src/lib/analytics/csv";
import { fmtCompact, fmtMoneyShort } from "../src/lib/money";

test("ürün aileleri ve araç marka/model eşlemesi", () => {
  const a = classifyProduct("Tavan Sistemi Fiat Doblo");
  assert.equal(a.family, FAMILY.RACK); assert.equal(a.brand, "Fiat"); assert.equal(a.model, "Doblo");
  assert.equal(classifyProduct("Tavan Sistemi Ford Transit").brand, "Ford");
  assert.equal(classifyProduct("Tavan Sistemi Renault Kangoo Yerli").sub, "Yerli");
  assert.equal(classifyProduct("Tavan Sistemi Fiat Doblo (İthal)").sub, "İthal");
  assert.equal(classifyProduct("FIAT DOBLO 2023").family, FAMILY.RACK); // yalnız araç adı → tavan sistemi
  assert.equal(classifyProduct("Bisiklet Taşıyıcı 3'lü").family, FAMILY.CARRIER);
  assert.equal(classifyProduct("Bisiklet Taşıyıcı 3'lü").sub, "Bisiklet taşıyıcı");
  assert.equal(classifyProduct("Yük Kutusu 420L").sub, "Yük kutusu");
  assert.equal(classifyProduct("Özel Üretim Taşıyıcı").sub, "Özel üretim");
  assert.equal(classifyProduct("Yük Kutusu Kapağı").family, FAMILY.KAPAK); // kapak, taşıyıcıdan önce
  assert.equal(classifyProduct("Bağlantı Aparatı").family, FAMILY.APARAT);
  assert.equal(classifyProduct("Bağlantı Kiti").family, FAMILY.PART);
  assert.equal(classifyProduct("Bağlantı Kiti").sub, "Bağlantı & kilit");
  assert.equal(classifyProduct("Kilit Seti").family, FAMILY.PART);
  assert.equal(classifyProduct("LED Aydınlatma Seti").sub, "Aydınlatma & elektrik");
  assert.equal(classifyProduct("Montaj Hizmeti").family, FAMILY.HIZMET);
  assert.equal(classifyProduct("Montaj Hizmeti").sub, "Montaj");
  assert.equal(classifyProduct("Kargo").family, FAMILY.HIZMET);
  assert.equal(classifyProduct("XYZ").family, FAMILY.DIGER);
  assert.equal(classifyProduct("Tavan Sistemi (Toptan)").brand, UNKNOWN_BRAND);
});

test("dönemler İstanbul gününe göre ve önceki dönem karşılaştırması", () => {
  const now = new Date("2026-10-30T09:00:00Z");
  const y = resolvePeriod({ donem: "1y" }, now);
  assert.equal(y.fromDay, "2025-10-31"); assert.equal(y.toDay, "2026-10-30");
  assert.equal(y.from.toISOString(), "2025-10-30T21:00:00.000Z");
  const d30 = resolvePeriod({ donem: "30g" }, now);
  assert.equal(d30.days, 30); assert.equal(d30.fromDay, "2026-10-01");
  assert.equal(d30.prevTo.toISOString(), new Date("2026-09-30T23:59:59.999+03:00").toISOString());
  const g = resolvePeriod({ donem: "gecenyil" }, now);
  assert.equal(g.fromDay, "2025-01-01"); assert.equal(g.toDay, "2025-12-31");
  assert.equal(g.prevFrom.toISOString(), new Date("2024-01-01T00:00:00+03:00").toISOString());
  const b = resolvePeriod({ donem: "buyil" }, now);
  assert.equal(b.fromDay, "2026-01-01"); assert.equal(b.prevTo.toISOString(), new Date("2025-10-30T23:59:59.999+03:00").toISOString());
  const o = resolvePeriod({ donem: "ozel", baslangic: "2025-03-31", bitis: "2025-03-01" }, now);
  assert.equal(o.fromDay, "2025-03-01"); assert.equal(o.toDay, "2025-03-31"); assert.equal(o.days, 31);
  assert.equal(resolvePeriod({ donem: "ozel" }, now).key, "1y");
  assert.equal(resolvePeriod({ donem: "zzz" }, now).key, "1y");
  // İstanbul'da gece yarısından sonra yeni gün
  assert.equal(resolvePeriod({ donem: "30g" }, new Date("2026-10-30T22:30:00Z")).toDay, "2026-10-31");
});

test("para birimi seçimi ve ay listesi", () => {
  assert.equal(resolveCurrency("eur", ["TL", "EUR"]), "EUR");
  assert.equal(resolveCurrency("USD", ["TL", "EUR"]), "TL");
  assert.equal(resolveCurrency(undefined, ["EUR"]), "EUR");
  assert.deepEqual(monthsBetween("2025-11-15", "2026-02-01"), ["2025-11", "2025-12", "2026-01", "2026-02"]);
});

test("CSV: BOM, noktalı virgül, ondalık virgül, kaçış", () => {
  const csv = toCsv([{ a: 'Ad; "x"', b: 1234.5, c: "2026-03-05T09:00:00Z" }, { a: "Düz", b: null, c: null }], [
    { key: "a", label: "Müşteri" }, { key: "b", label: "Ciro", type: "money" }, { key: "c", label: "Tarih", type: "date" },
  ]);
  assert.ok(csv.startsWith("\uFEFF"));
  const lines = csv.slice(1).split("\r\n");
  assert.equal(lines[0], "Müşteri;Ciro;Tarih");
  assert.equal(lines[1], '"Ad; ""x""";1234,5;05.03.2026');
  assert.equal(lines[2], "Düz;;");
});

test("kısa tutar biçimi ICU'dan bağımsız (sunucu = tarayıcı)", () => {
  assert.equal(fmtCompact(51_122_948), "51,1\u00a0Mn");
  assert.equal(fmtCompact(12_617), "12,6\u00a0B");
  assert.equal(fmtCompact(950), "950");
  assert.equal(fmtMoneyShort(51_122_948, "TL"), "₺51,1\u00a0Mn");
  assert.equal(fmtMoneyShort(-2_500, "EUR"), "-€2,5\u00a0B");
  assert.equal(fmtMoneyShort(0, "TL"), "₺0");
});
