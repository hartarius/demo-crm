/**
 * Product families / model drill-down — EASY-TO-MAINTAIN MAPPING FILE
 * --------------------------------------------------------------
 * The demo CRM's fictional product classification. Family/sub group/vehicle
 * brand/model are derived from product names on sale lines.
 * Classification happens at query time; editing this file is enough.
 *
 * How to edit?
 *  - Rules are tried top to bottom; the FIRST match wins.
 *  - Keywords are written in UPPERCASE, folded from Turkish characters (Ç→C, Ğ→G, İ→I, Ö→O, Ş→S, Ü→U)
 *    and searched as "whole words" inside the product name. If a word prefix is enough, end it with *: "INSTALL*".
 *  - New vehicle brand/model: add to VEHICLE_BRANDS. Models not in the list are derived from the name automatically.
 */

export type ProductClass = {
  family: string; // Main family (Roof Rack System, Carrier, …)
  sub: string; // Sub group (Domestic/Imported, carrier type, part group …)
  brand: string | null; // Vehicle brand for roof rack systems
  model: string | null; // Vehicle model for roof rack systems
};

export const FAMILY = {
  RACK: "Roof Rack System",
  CARRIER: "Carrier",
  PART: "Spare Part",
  HITCH: "Hitch Accessory",
  COVER: "Cover & Accessories",
  SERVICE: "Service & Installation",
  OTHER: "Other",
} as const;

/** Main colors (so family colors stay stable across charts) */
export const FAMILY_COLORS: Record<string, string> = {
  [FAMILY.RACK]: "#4f46e5",
  [FAMILY.CARRIER]: "#0ea5e9",
  [FAMILY.PART]: "#8b5cf6",
  [FAMILY.HITCH]: "#f59e0b",
  [FAMILY.COVER]: "#ec4899",
  [FAMILY.SERVICE]: "#10b981",
  [FAMILY.OTHER]: "#a1a1aa",
};

type Rule = { sub: string; any: string[] };

/** 1) Service and installation lines (not products; shown separately in product rankings) */
export const SERVICE_RULES: Rule[] = [
  { sub: "Installation", any: ["INSTALL*", "MOUNTING*"] },
  { sub: "Shipping", any: ["SHIPPING", "FREIGHT", "DELIVERY", "CARGO FEE"] },
  { sub: "Repair & maintenance", any: ["REPAIR*", "MAINTENANCE*", "OVERHAUL*", "SERVICE WORK", "LABOR*"] },
  { sub: "Other service", any: ["SERVICE*", "CONSULTING*", "CONSULTANCY*", "PRICE DIFFERENCE", "TRAINING*"] },
];

/** 2) Covers and accessories (includes carrier box covers; prefix match for spellings like "Covered") */
export const COVER_RULES: Rule[] = [
  { sub: "Cover", any: ["COVER*"] },
  { sub: "Accessories", any: ["WIND*", "BAG*", "HOLDER*", "LADDER*"] },
];

/** 3) Hitch accessories (except roof rack systems that mention a vehicle brand) */
export const HITCH_RULES: Rule[] = [
  { sub: "Riser", any: ["RISER*", "LIFT*"] },
  { sub: "Hitch accessory", any: ["HITCH*", "ADAPTER*"] },
];

/** 4) Carriers – by type */
export const CARRIER_RULES: Rule[] = [
  { sub: "Bike carrier", any: ["BIKE*", "BICYCLE*"] },
  { sub: "Ski carrier", any: ["SKI*"] },
  { sub: "Kayak carrier", any: ["KAYAK*", "CANOE*"] },
  { sub: "Cargo box", any: ["CARGO BOX", "ROOF BOX", "BOX"] },
  { sub: "Platform", any: ["PLATFORM*"] },
  { sub: "Motorcycle carrier", any: ["MOTORCYCLE*", "MOTO*"] },
  { sub: "Custom build", any: ["CUSTOM*", "BESPOKE*"] },
];

/** 5) Spare parts – by group */
export const PART_RULES: Rule[] = [
  { sub: "Locks & fittings", any: ["LOCK*", "FITTING*", "CLAMP*", "HINGE*"] },
  { sub: "Feet & mounting kits", any: ["FOOT*", "FEET*", "BRACKET*", "MOUNT KIT", "MOUNTING KIT"] },
  { sub: "Straps & fastening", any: ["STRAP*", "TIE DOWN", "ROPE", "FASTEN*", "SAFETY*", "HOOK*"] },
  { sub: "Lighting & electrical", any: ["LAMP*", "LED*", "CABLE*", "SOCKET*", "ELECTRIC*", "LIGHTING*"] },
  { sub: "Misc materials", any: ["MISC*", "MATERIAL*", "PART*", "SPARE PART", "EQUIPMENT"] },
];

/**
 * Vehicle brands and models (roof rack drill-down).
 * aliases: words in the product name that identify the brand; models: [keywords, displayed name] – longer/specific ones first.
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
  { brand: "Mercedes-Benz", aliases: ["MERCEDES"], models: [[["VITO"], "Vito"], [["VIANO"], "Viano"], [["SPRINTER"], "Sprinter"], [["CITAN"], "Citan"], [["GLC"], "GLC"], [["C200", "C180"], "C-Class"], [["EQA"], "EQA"]] },
  { brand: "BMW", aliases: ["BMW"], models: [[["X1"], "X1"], [["X3"], "X3"], [["316", "316I", "320D"], "3 Series"], [["216D"], "2 Series"]] },
  { brand: "Audi", aliases: ["AUDI"], models: [[["A3"], "A3"], [["A4"], "A4"], [["Q2"], "Q2"], [["Q5"], "Q5"]] },
];

/** Roof rack lines with no brand written */
export const UNKNOWN_BRAND = "No brand specified";
export const UNKNOWN_MODEL = "No model specified";
/** Words skipped while deriving a model name automatically */
const MODEL_STOP = new Set(["ROOF", "RACK", "SYSTEM", "DOMESTIC", "IMPORTED", "MOUNT", "UNSPECIFIED", "BOX"]);

// ---------------------------------------------------------------------------------------------

/** "Roof Rack System Fiat Doblo" → " ROOF RACK SYSTEM FIAT DOBLO " (for word search) */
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
    // Model not in the list: take the words after the brand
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

/** Splits a sale line (product name + category) into family/sub group/brand/model */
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

  // 1) Service and installation
  const svc = firstRule(t, SERVICE_RULES);
  if (svc) return out(FAMILY.SERVICE, svc);

  // 2) Roof rack system: name/category says "roof"; sub group shows origin (Domestic/Imported)
  const origin = has(cat, "DOMESTIC") || has(t, "DOMESTIC") ? "Domestic" : has(cat, "IMPORTED") || has(t, "IMPORTED") ? "Imported" : "Unspecified";
  const vehicle = detectVehicle(name);
  if (has(t, "ROOF") || has(t, "RACK") || has(cat, "ROOF") || has(cat, "RACK")) {
    return out(FAMILY.RACK, origin, vehicle?.brand ?? UNKNOWN_BRAND, vehicle?.model ?? UNKNOWN_MODEL);
  }

  // Lines entered with only a vehicle name ("FIAT DOBLO", "FORD RANGER 2023") are roof rack sales
  if (
    vehicle &&
    !firstRule(t, CARRIER_RULES) && !firstRule(t, PART_RULES) &&
    !firstRule(t, HITCH_RULES) && !firstRule(t, COVER_RULES)
  )
    return out(FAMILY.RACK, origin, vehicle.brand, vehicle.model);

  // 3) Covers and accessories (carrier covers land here too)
  const cover = firstRule(t, COVER_RULES);
  if (cover || has(cat, "COVER")) return out(FAMILY.COVER, cover ?? "Accessories");

  // 4) Hitch accessories (before part groups)
  const hitch = firstRule(t, HITCH_RULES);
  if (hitch || has(cat, "HITCH")) return out(FAMILY.HITCH, hitch ?? "Hitch accessory");

  // 5) Carriers
  const carrier = firstRule(t, CARRIER_RULES);
  if (carrier) return out(FAMILY.CARRIER, carrier);
  if (has(t, "CARRIER") || has(cat, "CARRIER")) return out(FAMILY.CARRIER, "Custom build");

  // 6) Spare parts
  const part = firstRule(t, PART_RULES);
  if (part || has(cat, "SPARE PART") || has(cat, "PART")) return out(FAMILY.PART, part ?? "Misc materials");

  return out(FAMILY.OTHER, "Other product");
}
