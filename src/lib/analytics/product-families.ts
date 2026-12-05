/**
 * Ürün aileleri / model kırılımı – BAKIMI KOLAY EŞLEME DOSYASI
 * --------------------------------------------------------------
 * Demo CRM'nin kurgusal ürün sınıflandırması. Satış kalemlerindeki ürün adlarından
 * aile/alt grup/araç markası/modeli çıkarılır.
 * Sınıflandırma sorgu anında yapılır; bu dosyayı değiştirmek yeterlidir.
 *
 * Nasıl düzenlenir?
 *  - Kurallar yukarıdan aşağı denenir, İLK eşleşen kazanır.
 *  - Anahtar kelimeler Türkçe karakterlerden arındırılmış BÜYÜK harfle yazılır (Ç→C, Ğ→G, İ→I, Ö→O, Ş→S, Ü→U)
 *    ve ürün adında "kelime olarak" aranır. Kelimenin başı yeterliyse sonuna * koyun: "MONTAJ*".
 *  - Yeni araç markası/modeli: VEHICLE_BRANDS listesine ekleyin. Listede olmayan model, addan otomatik çıkarılır.
 */

export type ProductClass = {
  family: string; // Ana aile (Tavan Sistemi, Taşıyıcı, …)
  sub: string; // Alt grup (Yerli/İthal, taşıyıcı tipi, parça grubu …)
  brand: string | null; // Tavan sistemi için araç markası
  model: string | null; // Tavan sistemi için araç modeli
};

export const FAMILY = {
  RACK: "Tavan Sistemi",
  CARRIER: "Taşıyıcı",
  PART: "Yedek Parça",
  APARAT: "Bağlantı Aparatı",
  KAPAK: "Kapak & Ek Donanım",
  HIZMET: "Hizmet & Montaj",
  DIGER: "Diğer",
} as const;

/** Ana renkler (grafiklerde aile renkleri sabit kalsın diye) */
export const FAMILY_COLORS: Record<string, string> = {
  [FAMILY.RACK]: "#4f46e5",
  [FAMILY.CARRIER]: "#0ea5e9",
  [FAMILY.PART]: "#8b5cf6",
  [FAMILY.APARAT]: "#f59e0b",
  [FAMILY.KAPAK]: "#ec4899",
  [FAMILY.HIZMET]: "#10b981",
  [FAMILY.DIGER]: "#a1a1aa",
};

type Rule = { sub: string; any: string[] };

/** 1) Hizmet ve montaj kalemleri (ürün değildir; ürün sıralamalarında ayrı gösterilir) */
export const SERVICE_RULES: Rule[] = [
  { sub: "Montaj", any: ["MONTAJ*"] },
  { sub: "Kargo", any: ["KARGO"] },
  { sub: "Tamir & bakım", any: ["TAMIR*", "BAKIM*", "ONARIM*", "REVIZYON", "ISCILIK"] },
  { sub: "Diğer hizmet", any: ["HIZMET*", "DANISMANLIK*", "FIYAT FARKI", "EGITIM*"] },
];

/** 2) Kapak ve ek donanım (taşıyıcı kutu kapakları dahil; "Kapağı" gibi ekli yazımlar için baştan eşleme) */
export const KAPAK_RULES: Rule[] = [
  { sub: "Kapak", any: ["KAPA*"] },
  { sub: "Ek donanım", any: ["RUZGARLIK", "TORBA*", "TUTUCU*", "MERDIVEN*"] },
];

/** 3) Bağlantı aparatları (araç markası geçen tavan sistemleri hariç) */
export const APARAT_RULES: Rule[] = [
  { sub: "Yükseltme aparatı", any: ["YUKSELTME*"] },
  { sub: "Bağlantı aparatı", any: ["APARAT*"] },
];

/** 4) Taşıyıcılar – tipine göre */
export const CARRIER_RULES: Rule[] = [
  { sub: "Bisiklet taşıyıcı", any: ["BISIKLET"] },
  { sub: "Kayak taşıyıcı", any: ["KAYAK"] },
  { sub: "Kano taşıyıcı", any: ["KANO"] },
  { sub: "Yük kutusu", any: ["YUK KUTUSU"] },
  { sub: "Platform", any: ["PLATFORM"] },
  { sub: "Motosiklet taşıyıcı", any: ["MOTOSIKLET"] },
  { sub: "Özel üretim", any: ["OZEL URETIM"] },
];

/** 5) Yedek parçalar – gruplarına göre */
export const PART_RULES: Rule[] = [
  { sub: "Bağlantı & kilit", any: ["KILIT*", "BAGLANTI*", "KELEPCE*", "MENTESE*"] },
  { sub: "Ayak & montaj kiti", any: ["AYAK*", "BRACKET*", "MONTAJ KITI"] },
  { sub: "Kayış & sabitleme", any: ["KAYIS*", "SPANZET", "HALAT", "EMNIYET*", "KANCALI*"] },
  { sub: "Aydınlatma & elektrik", any: ["LAMBA*", "LED*", "KABLO*", "SOKET*", "ELEKTRIK*", "AYDINLATMA*"] },
  { sub: "Muhtelif malzeme", any: ["MUHTELIF", "PARCA*", "EKIPMAN", "YEDEK PARCA"] },
];

/**
 * Araç markaları ve modelleri (tavan sistemi kırılımı).
 * aliases: ürün adında markayı tanıtan kelimeler; models: [anahtar kelimeler, gösterilecek ad] – uzun/özel olan önce.
 */
export type VehicleBrand = { brand: string; aliases: string[]; modelHints?: string[]; models: [string[], string][] };
export const VEHICLE_BRANDS: VehicleBrand[] = [
  { brand: "Fiat", aliases: ["FIAT"], models: [[["DOBLO GENIS"], "Doblo Geniş Aile"], [["DOBLO"], "Doblo"], [["EGEA"], "Egea"], [["FIORINO"], "Fiorino"], [["DUCATO"], "Ducato"], [["LINEA"], "Linea"], [["PUNTO"], "Punto"]] },
  { brand: "Ford", aliases: ["FORD"], modelHints: ["TRANSIT", "CUSTOM"], models: [[["TOURNEO CUSTOM"], "Tourneo Custom"], [["TRANSIT KASALI"], "Transit Kasalı"], [["CUSTOM"], "Transit Custom"], [["TRANSIT"], "Transit"], [["CONNECT"], "Connect"], [["COURIER"], "Courier"], [["RANGER"], "Ranger"], [["FOCUS"], "Focus"], [["FIESTA"], "Fiesta"], [["KUGA"], "Kuga"]] },
  { brand: "Renault", aliases: ["RENAULT"], modelHints: ["KANGOO", "MEGANE"], models: [[["CLIO SYMBOL"], "Clio Symbol"], [["GRANDTOUR", "CLIO SW"], "Clio Grandtour/SW"], [["CLIO"], "Clio"], [["KANGOO"], "Kangoo"], [["MEGANE"], "Megane"], [["FLUENCE"], "Fluence"], [["TRAFIC"], "Trafic"], [["MASTER"], "Master"], [["EXPRESS"], "Express"], [["CAPTUR"], "Captur"]] },
  { brand: "Volkswagen", aliases: ["VOLKSWAGEN", "WOLKSVAGEN", "VW"], modelHints: ["GOLF", "CADDY"], models: [[["CADDY"], "Caddy"], [["T5"], "Transporter T5"], [["T6"], "Transporter T6"], [["TRANSPORTER"], "Transporter"], [["CARAVELLA", "CARAVELLE"], "Caravelle"], [["AMAROK"], "Amarok"], [["PASSAT"], "Passat"], [["GOLF"], "Golf"], [["POLO"], "Polo"], [["CRAFTER"], "Crafter"], [["TIGUAN"], "Tiguan"]] },
  { brand: "Toyota", aliases: ["TOYOTA"], models: [[["HILUX"], "Hilux"], [["COROLLA CROSS"], "Corolla Cross"], [["COROLLA"], "Corolla"], [["RAV 4", "RAV4"], "RAV4"], [["YARIS"], "Yaris"], [["C HR", "CHR"], "C-HR"], [["PROACE"], "Proace City"], [["AVENSIS"], "Avensis"]] },
  { brand: "Hyundai", aliases: ["HYUNDAI"], models: [[["ACCENT"], "Accent Era/Blue"], [["H100", "H 100"], "H100"], [["STAREX"], "Starex"], [["STARIA"], "Staria"], [["TUCSON"], "Tucson"], [["I30"], "i30"], [["SANTA FE"], "Santa Fe"]] },
  { brand: "Peugeot", aliases: ["PEUGEOT", "PEUGOT"], models: [[["RIFTER"], "Rifter"], [["PARTNER TEPE"], "Partner Tepee"], [["PARTNER"], "Partner"], [["BIPPER"], "Bipper"], [["BOXER"], "Boxer"], [["2008"], "2008"], [["3008"], "3008"], [["5008"], "5008"], [["307"], "307"]] },
  { brand: "Citroën", aliases: ["CITROEN"], models: [[["BERLINGO"], "Berlingo"], [["NEMO"], "Nemo"], [["JUMPER"], "Jumper"], [["JUMPY"], "Jumpy"], [["C4"], "C4"], [["C3"], "C3"]] },
  { brand: "Opel", aliases: ["OPEL"], models: [[["COMBO"], "Combo"], [["ASTRA J"], "Astra J"], [["ASTRA H"], "Astra H"], [["ASTRA"], "Astra"], [["MOKKA"], "Mokka"], [["CORSA"], "Corsa"], [["VIVARO"], "Vivaro"], [["ZAFIRA"], "Zafira"], [["MERIVA"], "Meriva"]] },
  { brand: "Mercedes-Benz", aliases: ["MERCEDES"], models: [[["VITO"], "Vito"], [["VIANO"], "Viano"], [["SPRINTER"], "Sprinter"], [["CITAN"], "Citan"], [["GLC"], "GLC"], [["C200", "C180"], "C-Serisi"], [["EQA"], "EQA"]] },
  { brand: "BMW", aliases: ["BMW"], models: [[["X1"], "X1"], [["X3"], "X3"], [["316", "316I", "320D"], "3 Serisi"], [["216D"], "2 Serisi"]] },
  { brand: "Audi", aliases: ["AUDI"], models: [[["A3"], "A3"], [["A4"], "A4"], [["Q2"], "Q2"], [["Q5"], "Q5"]] },
];

/** Marka yazılmamış, yalnızca araçla ilgili tavan sistemi kalemleri */
export const UNKNOWN_BRAND = "Marka belirtilmemiş";
export const UNKNOWN_MODEL = "Model belirtilmemiş";
/** Model adı otomatik çıkarılırken atlanan kelimeler */
const MODEL_STOP = new Set(["TAVAN", "SISTEMI", "SISTEM", "YERLI", "ITHAL", "MONTAJ", "BELIRTLI", "KASA"]);

// ---------------------------------------------------------------------------------------------

/** "Tavan Sistemi Fiat Doblo" → " TAVAN SISTEMI FIAT DOBLO " (kelime araması için) */
export function normText(s: string): string {
  const up = s.toLocaleUpperCase("tr-TR").replace(/[ÇĞİIÖŞÜÂÎÛ]/g, (c) => ({ Ç: "C", Ğ: "G", İ: "I", I: "I", Ö: "O", Ş: "S", Ü: "U", Â: "A", Î: "I", Û: "U" })[c] ?? c);
  return ` ${up.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z0-9]+/g, " ").trim()} `;
}

function has(t: string, kw: string): boolean {
  if (kw.endsWith("*")) return new RegExp(` ${kw.slice(0, -1).replace(/ /g, " ")}`).test(t);
  return t.includes(` ${kw} `);
}
const anyOf = (t: string, kws: string[]) => kws.some((k) => has(t, k));
const firstRule = (t: string, rules: Rule[]) => rules.find((r) => anyOf(t, r.any))?.sub ?? null;

function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|\s|-)([a-z])/g, (_m, a, b) => a + b.toUpperCase());
}

export function detectVehicle(name: string): { brand: string; model: string } | null {
  const t = normText(name);
  for (const b of VEHICLE_BRANDS) {
    const alias = b.aliases.find((a) => has(t, a));
    const hint = !alias && b.modelHints?.find((h) => has(t, h));
    if (!alias && !hint) continue;
    const m = b.models.find(([kws]) => anyOf(t, kws));
    if (m) return { brand: b.brand, model: m[1] };
    // Listede olmayan model: markadan sonraki kelimeler
    const after = alias ? t.slice(t.indexOf(` ${alias} `) + alias.length + 2) : t;
    const words: string[] = [];
    for (const w of after.trim().split(" ")) {
      if (!w || /^(55R?|E\d+\w*|\d{4,})$/.test(w) || (/^\d+$/.test(w) && words.length)) break;
      if (MODEL_STOP.has(w)) { if (words.length) break; else continue; }
      words.push(w);
      if (words.length >= 2) break;
    }
    return { brand: b.brand, model: words.length ? titleCase(words.join(" ")) : UNKNOWN_MODEL };
  }
  return null;
}

const cache = new Map<string, ProductClass>();

/** Bir satış kalemini (ürün adı + kategori) aile/alt grup/marka/modele ayırır */
export function classifyProduct(name: string, category?: string | null): ProductClass {
  const key = `${name}\u0000${category ?? ""}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const r = classify(name, category ?? null);
  if (cache.size > 5000) cache.clear();
  cache.set(key, r);
  return r;
}

function classify(name: string, category: string | null): ProductClass {
  const t = normText(name);
  const cat = normText(category ?? "");
  const out = (family: string, sub: string, brand: string | null = null, model: string | null = null): ProductClass => ({ family, sub, brand, model });

  // 1) Hizmet ve montaj
  const svc = firstRule(t, SERVICE_RULES);
  if (svc) return out(FAMILY.HIZMET, svc);

  // 2) Tavan sistemi: ada/kategoriye "tavan" yazılır, alt grup menşei (Yerli/İthal) gösterir
  const origin = has(cat, "YERLI") || has(t, "YERLI") ? "Yerli" : has(cat, "ITHAL") || has(t, "ITHAL") ? "İthal" : "Belirtilmemiş";
  const vehicle = detectVehicle(name);
  if (has(t, "TAVAN") || has(cat, "TAVAN")) {
    return out(FAMILY.RACK, origin, vehicle?.brand ?? UNKNOWN_BRAND, vehicle?.model ?? UNKNOWN_MODEL);
  }

  // Yalnızca araç adıyla girilmiş kalemler ("FIAT DOBLO", "FORD RANGER 2023") tavan sistemi satışıdır
  if (
    vehicle &&
    !firstRule(t, CARRIER_RULES) && !firstRule(t, PART_RULES) &&
    !firstRule(t, APARAT_RULES) && !firstRule(t, KAPAK_RULES)
  )
    return out(FAMILY.RACK, origin, vehicle.brand, vehicle.model);

  // 3) Kapak ve ek donanım (taşıyıcı kapağı da buraya düşer)
  const kapak = firstRule(t, KAPAK_RULES);
  if (kapak || has(cat, "KAPAK")) return out(FAMILY.KAPAK, kapak ?? "Ek donanım");

  // 4) Bağlantı aparatları (parça grubundan önce)
  const aparat = firstRule(t, APARAT_RULES);
  if (aparat || has(cat, "APARAT")) return out(FAMILY.APARAT, aparat ?? "Bağlantı aparatı");

  // 5) Taşıyıcılar
  const carrier = firstRule(t, CARRIER_RULES);
  if (carrier) return out(FAMILY.CARRIER, carrier);
  if (has(t, "TASIYICI") || has(cat, "TASIYICI")) return out(FAMILY.CARRIER, "Özel üretim");

  // 6) Yedek parçalar
  const part = firstRule(t, PART_RULES);
  if (part || has(cat, "YEDEK PARCA") || has(cat, "PARCA")) return out(FAMILY.PART, part ?? "Muhtelif malzeme");

  return out(FAMILY.DIGER, "Diğer ürün");
}
