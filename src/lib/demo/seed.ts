/**
 * DEMO DATA — completely fictional sample records.
 * ------------------------------------------------
 * resetDemoData(prisma): clears all application tables and regenerates the sample data below:
 *   ~60 customers, ~25 suppliers, ~120 jobs, ~400 sale documents (+lines), ~80 purchase documents (+lines),
 *   ~30 dealers, general bots and ~12 sample reports, chats for the demo user.
 * All names/emails/phones are fake (e.g. "Sample Logistics Ltd.", @example.com, 0555 000 xx xx).
 * Randomness is seeded (deterministic), so each run produces a similar dataset.
 */
import { randomBytes } from "crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import type { ErpKind } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_BOTS } from "../bots";
import { CHAT_DEMO_REPLY } from "../chat";
import provincesGeo from "../geo/tr-iller.json";

export type DemoCounts = {
  users: number; bots: number; customers: number; suppliers: number; jobs: number;
  sales: number; saleItems: number; purchases: number; purchaseItems: number;
  dealers: number; reports: number; conversations: number; chatMessages: number; erpImports: number;
};

// --- Seeded randomness (deterministic) --------------------------------------------------------

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261205);
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
const chance = (p: number) => rnd() < p;
const pad = (n: number | string, w = 4) => String(n).padStart(w, "0");
const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);
const daysFrom = (d: Date, n: number) => new Date(d.getTime() + n * 86400_000);

// --- Province centers ---------------------------------------------------------------------------

type IlProps = { p: number; n: string; c: [number, number] };
const FEATURES = (provincesGeo as unknown as { features: { properties: IlProps }[] }).features;
const PROVINCES: { p: number; name: string; lat: number; lng: number }[] = FEATURES
  .map((f) => ({ p: f.properties.p, name: f.properties.n, lat: f.properties.c[0], lng: f.properties.c[1] }))
  .filter((p) => p.p !== 35);

// --- Fictional name ingredients ------------------------------------------------------------------

const ADJ = ["Sample", "Demo", "Specimen", "Blue Bird", "Green Valley", "North Star", "Sunshine", "Moonlight", "Starfish", "Fictional", "Test", "First Sample"] as const;
const SECTOR = [
  "Logistics Ltd.", "Construction Inc.", "Tourism (Sample)", "Automotive (Sample)", "Cargo Ltd.", "Rent A Car (Sample)",
  "Municipality Works (Sample)", "Equipment Inc.", "Distribution Ltd.", "Retail Chain (Sample)",
] as const;
const SUPPLIER_TYPE = [
  "Metal Works (Sample)", "Plastics Inc. (Sample)", "Aluminum Ltd. (Sample)", "Paint & Coating (Sample)",
  "Electrical Inc. (Sample)", "Packaging Works (Sample)", "Cable Ltd. (Sample)", "Chemicals Inc. (Sample)",
  "Glass Works (Sample)", "Machinery Ltd. (Sample)",
] as const;
const FIRST = ["Alex", "Jordan", "Taylor", "Casey", "Riley", "Morgan", "Avery", "Quinn", "Skyler", "Robin", "Dana", "Jamie"] as const;
const LAST = ["Sample", "Demo", "Specimen", "Fictional", "Test", "Demoson"] as const;
const CLASS1 = ["DEALER", "RETAIL", "WHOLESALE", "CORPORATE"] as const;
const TAX_OFFICE = ["Sample Tax Office", "Specimen Tax Office", "Demo Tax Office", "Central Tax Office (Sample)"] as const;
const SOURCE = ["Trade fair (sample)", "Website form (sample)", "Dealer application (sample)", "Tender (sample)", "Referral (sample)"] as const;
const JOB_STATUS_POOL = ["TEKLIF", "TEKLIF", "SIPARIS", "SIPARIS", "URETIMDE", "URETIMDE", "TESLIM_EDILDI", "TESLIM_EDILDI", "IPTAL"] as const;
const fakeTaxNo = (i: number) => ("0000000000" + String(i + 1)).slice(-10); // obviously fake: 00000000xx
const phone = () => `0555 000 ${int(10, 99)} ${int(10, 99)}`;

// --- Product catalog (matches the demo classification 1:1) ----------------------------------------

export const CATALOG: { name: string; category: string; price: number }[] = [
  // Roof Rack System
  { name: "Roof Rack System Fiat Doblo", category: "Roof Rack System", price: 9800 },
  { name: "Roof Rack System Fiat Doblo (Imported)", category: "Roof Rack System", price: 12400 },
  { name: "Roof Rack System Ford Transit", category: "Roof Rack System", price: 11500 },
  { name: "Roof Rack System Ford Transit (Domestic)", category: "Roof Rack System", price: 10250 },
  { name: "Roof Rack System Renault Kangoo", category: "Roof Rack System", price: 9400 },
  { name: "Roof Rack System Volkswagen Caddy", category: "Roof Rack System", price: 10900 },
  { name: "Roof Rack System Peugeot Partner", category: "Roof Rack System", price: 10150 },
  { name: "Roof Rack System Citroën Berlingo", category: "Roof Rack System", price: 10300 },
  { name: "Roof Rack System Opel Combo", category: "Roof Rack System", price: 10650 },
  { name: "Roof Rack System Mercedes Sprinter", category: "Roof Rack System", price: 13800 },
  { name: "Roof Rack System Toyota Hilux", category: "Roof Rack System", price: 12750 },
  { name: "Roof Rack System Hyundai H100", category: "Roof Rack System", price: 9900 },
  // Carrier
  { name: "Bike Carrier 3-Bike", category: "Carrier", price: 4650 },
  { name: "Bike Carrier 2-Bike", category: "Carrier", price: 3850 },
  { name: "Ski Carrier", category: "Carrier", price: 3200 },
  { name: "Kayak Carrier", category: "Carrier", price: 5400 },
  { name: "Cargo Box 420L", category: "Carrier", price: 15900 },
  { name: "Cargo Box 350L", category: "Carrier", price: 13400 },
  { name: "Platform 150x120", category: "Carrier", price: 7200 },
  { name: "Motorcycle Carrier", category: "Carrier", price: 6100 },
  { name: "Custom Build Carrier", category: "Carrier", price: 8800 },
  // Spare Part
  { name: "Lock Set", category: "Spare Part", price: 850 },
  { name: "Fitting Kit", category: "Spare Part", price: 1200 },
  { name: "Foot Set", category: "Spare Part", price: 1650 },
  { name: "Strap Set", category: "Spare Part", price: 950 },
  { name: "LED Lighting Set", category: "Spare Part", price: 2100 },
  { name: "Cable Set", category: "Spare Part", price: 640 },
  { name: "Misc Materials", category: "Spare Part", price: 380 },
  // Hitch Accessory
  { name: "Hitch Accessory", category: "Hitch Accessory", price: 1450 },
  { name: "Riser 50mm", category: "Hitch Accessory", price: 980 },
  // Cover & Accessories
  { name: "Cargo Box Cover", category: "Cover & Accessories", price: 2300 },
  { name: "Wind Deflector", category: "Cover & Accessories", price: 1750 },
  { name: "Bag Holder", category: "Cover & Accessories", price: 560 },
  // Service & Installation
  { name: "Installation Service", category: "Service & Installation", price: 1500 },
  { name: "Shipping", category: "Service & Installation", price: 450 },
  { name: "Repair & Maintenance", category: "Service & Installation", price: 2600 },
  { name: "Consulting Service", category: "Service & Installation", price: 3000 },
  // Other
  { name: "Other Product", category: "Other", price: 700 },
];

const SUPPLY_ITEMS = [
  "Steel Profile (Sample)", "Aluminum Profile", "Powder Paint (Bucket)", "Cable Reel", "Foot Pack",
  "Lock Mechanism", "Packaging Material", "Plastic Cap", "Screw & Nut Set", "Rubber Chock",
] as const;

// --- Sample bot reports (Markdown + tables) ------------------------------------------------------

const REPORT_TEMPLATES: Record<string, { title: string; tags: string[]; body: string }[]> = {
  "crm-botu": [
    {
      title: "Monthly sales summary (demo)",
      tags: ["sales", "summary"],
      body: `## Sales by family

This report is generated from sample data; real analyses live in the **Analytics** tab.

| Product family | Qty | Revenue (₺) |
|---|---:|---:|
| Roof Rack System | 142 | 1,548,000 |
| Carrier | 96 | 712,400 |
| Spare Part | 210 | 264,500 |
| Service & Installation | 88 | 141,200 |
| Cover & Accessories | 34 | 61,900 |

**Note:** Roof rack sales grew 12% this month. The best-selling model was the Fiat Doblo.`,
    },
    {
      title: "Top products this month (demo)",
      tags: ["sales", "product"],
      body: `## Best-selling products

| Product | Qty | Revenue (₺) |
|---|---:|---:|
| Roof Rack System Fiat Doblo | 28 | 274,400 |
| Cargo Box 420L | 19 | 302,100 |
| Bike Carrier 3-Bike | 17 | 79,050 |
| Installation Service | 41 | 61,500 |

Sample data — demo report.`,
    },
    {
      title: "Dealer sales ranking (demo)",
      tags: ["sales", "dealer"],
      body: `## Dealer ranking

| Dealer | City | Revenue (₺) | Invoices |
|---|---|---:|---:|
| Sample Auto Ankara | Ankara | 412,300 | 38 |
| Sample Auto Bursa | Bursa | 286,700 | 24 |
| Specimen Equipment Konya | Konya | 198,400 | 17 |

Details on the **Dealers** page.`,
    },
  ],
  "pazar-arastirma": [
    {
      title: "Roof rack market preview (demo)",
      tags: ["market"],
      body: `## Market outlook

| Segment | Share (%) | Note |
|---|---:|---|
| Commercial fleet | 42 | Fastest-growing segment |
| Individual | 31 | Seasonal uptick in spring |
| Corporate tender | 18 | Public procurement |
| Other | 9 | — |

Fictional research note; contains no real data.`,
    },
    {
      title: "Competitor price comparison (fictional)",
      tags: ["market", "price"],
      body: `## Price comparison

| Product | Us (₺) | Competitor A (₺) | Competitor B (₺) |
|---|---:|---:|---:|
| Roof Rack System Fiat Doblo | 9,800 | 10,400 | 9,600 |
| Bike Carrier 3-Bike | 4,650 | 4,900 | 4,500 |
| Cargo Box 420L | 15,900 | 16,800 | 15,400 |

All competitor prices are fictional.`,
    },
    {
      title: "Export potential note (fictional)",
      tags: ["market", "export"],
      body: `## Export note

Demand for roof rack systems is observed to be growing in neighboring markets (fictional scenario).

| Market | Demand growth (%) | Risk |
|---|---:|---|
| Market A | 18 | Low |
| Market B | 11 | Medium |
| Market C | 7 | High |

Demo content; not real market research.`,
    },
  ],
  "seo-analiz": [
    {
      title: "Site audit summary (demo)",
      tags: ["seo"],
      body: `## Audit scores

| Criterion | Weight | Score |
|---|---:|---:|
| Technical SEO | 30 | 26 |
| Content | 25 | 19 |
| Speed | 20 | 14 |
| Mobile UX | 15 | 13 |
| Backlinks | 10 | 7 |

Total score 79/100 — sample audit.`,
    },
    {
      title: "Search trends (sample)",
      tags: ["seo", "trend"],
      body: `## Highlighted search terms

| Term | Impressions | Clicks |
|---|---:|---:|
| roof rack system | 4,820 | 612 |
| bike carrier | 3,140 | 401 |
| cargo box | 2,960 | 388 |
| installation service | 1,120 | 204 |

Sample data.`,
    },
  ],
  "ihale-takip": [
    {
      title: "Open tender scan (demo)",
      tags: ["tender"],
      body: `## Eligibility-first tenders

| Tender | Institution | Bid deadline | Fit |
|---|---|---|---|
| TH-2026-014 | Sample Municipality | 12/12/2026 | High |
| TH-2026-021 | Specimen Works Dept. | 12/18/2026 | Medium |
| TH-2026-032 | Demo Holdings | 12/26/2026 | Low |

All tender records are fictional.`,
    },
    {
      title: "Concluded tenders (sample)",
      tags: ["tender", "result"],
      body: `## Past scans

| Period | Scanned | Eligible | Bid on |
|---|---:|---:|---:|
| Nov 2026 | 148 | 12 | 3 |
| Oct 2026 | 131 | 9 | 2 |
| Sep 2026 | 122 | 11 | 4 |

Sample data.`,
    },
  ],
  "tesvik-takip": [
    {
      title: "Support and grant calendar (demo)",
      tags: ["incentives"],
      body: `## Upcoming support programs

| Program | Application deadline | Est. support |
|---|---|---:|
| Sample Development Grant | 12/15/2026 | ₺500,000 |
| Specimen R&D Grant | 12/31/2026 | ₺250,000 |
| Demo Export Support | 01/20/2027 | ₺120,000 |

Program names and amounts are fictional.`,
    },
    {
      title: "Sample support programs (fictional)",
      tags: ["incentives", "report"],
      body: `## Support eligibility matrix

| Program | Fit (%) | Required document |
|---|---:|---|
| Program A | 82 | Activity report |
| Program B | 64 | Budget table |
| Program C | 41 | Certificate |

Demo content.`,
    },
  ],
};

// --- Main function ---------------------------------------------------------------------------------

const TRUNCATE_TABLES = [
  '"Session"', '"LoginAttempt"', '"ChatAttachment"', '"ChatMessage"', '"ChatConversation"',
  '"Report"', '"ApiKey"', '"Bot"', '"ErpImport"', '"PurchaseItem"', '"Purchase"', '"SaleItem"',
  '"Sale"', '"Job"', '"Dealer"', '"Customer"', '"Supplier"', '"User"',
].join(", ");

export const DEMO_USER_ID = "us000001";

export async function resetDemoData(db: PrismaClient): Promise<DemoCounts> {
  // 1) Clear all application tables (except the migrations table).
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${TRUNCATE_TABLES} RESTART IDENTITY CASCADE`);

  const counts: DemoCounts = {
    users: 0, bots: 0, customers: 0, suppliers: 0, jobs: 0, sales: 0, saleItems: 0,
    purchases: 0, purchaseItems: 0, dealers: 0, reports: 0, conversations: 0, chatMessages: 0, erpImports: 0,
  };

  // 2) Users (demo account + fictional team; team passwords are random and never written anywhere)
  const userRows: Prisma.UserCreateManyInput[] = [
    {
      id: DEMO_USER_ID,
      email: "demo@example.com",
      name: "Demo User",
      role: "ADMIN",
      passwordHash: await bcrypt.hash("demo1234", 12),
      lastLoginAt: daysAgo(0.02),
      lastSeenAt: daysAgo(0.005),
      createdAt: daysAgo(400),
    },
    {
      id: "us000002", email: "taylor.sample@example.com", name: "Taylor Sample", role: "MANAGER",
      passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url") + "7", 12),
      lastLoginAt: daysAgo(int(1, 20)), lastSeenAt: daysAgo(int(0, 4)), createdAt: daysAgo(int(100, 380)),
    },
    {
      id: "us000003", email: "morgan.demo@example.com", name: "Morgan Demo", role: "MANAGER",
      passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url") + "7", 12),
      lastLoginAt: daysAgo(int(1, 20)), lastSeenAt: daysAgo(int(0, 6)), createdAt: daysAgo(int(100, 380)),
    },
    {
      id: "us000004", email: "quinn.specimen@example.com", name: "Quinn Specimen", role: "ADMIN",
      passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url") + "7", 12),
      lastLoginAt: daysAgo(int(1, 20)), lastSeenAt: daysAgo(int(0, 3)), createdAt: daysAgo(int(100, 380)),
    },
  ];
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (adminPassword) {
    userRows.push({
      id: "us000099", email: "admin@example.com", name: "Admin", role: "ADMIN",
      passwordHash: await bcrypt.hash(adminPassword, 12),
      createdAt: daysAgo(400),
    });
  }
  await db.user.createMany({ data: userRows });
  counts.users = userRows.length;

  // 3) Bots
  const botRows: Prisma.BotCreateManyInput[] = DEFAULT_BOTS.map((b, i) => ({
    ...b, id: `bt${pad(String(i + 1), 6)}`, createdAt: daysAgo(400 - i),
  }));
  await db.bot.createMany({ data: botRows });
  counts.bots = botRows.length;
  const botIdBySlug = new Map(botRows.map((b) => [b.slug, b.id as string]));

  // 4) Customers (~60) — all obviously sample data; ERP ledger fields are filled with fake values
  const usedNames = new Set<string>();
  const customerRows: Prisma.CustomerCreateManyInput[] = [];
  const customerRefs: { id: string; idx: number; name: string; city: string; class1: string; contact: string; phone: string; email: string }[] = [];
  for (let i = 0; i < 60; i++) {
    let name = `${pick(ADJ)} ${pick(SECTOR)}`;
    while (usedNames.has(name)) name = `${pick(ADJ)} ${pick(SECTOR)} ${int(2, 9)}`;
    usedNames.add(name);
    const province = PROVINCES[i % PROVINCES.length];
    const contact = `${pick(FIRST)} ${pick(LAST)}`;
    const tel = phone();
    const email = `info${i + 1}@example.com`;
    const cls = pick(CLASS1);
    const overdue = chance(0.3);
    const registered = daysAgo(int(120, 1100));
    const id = `cu${pad(String(i + 1), 6)}`;
    customerRefs.push({ id, idx: i + 1, name, city: province.name, class1: cls, contact, phone: tel, email });
    customerRows.push({
      id,
      companyName: name,
      contactName: contact,
      phones: [tel, ...(chance(0.4) ? [phone()] : [])],
      emails: [email],
      city: province.name,
      source: pick(SOURCE),
      notes: chance(0.5) ? "Sample record: makes seasonal purchases for fleet needs (demo data)." : null,
      isSample: true,
      importBatch: "demo-data",
      createdById: DEMO_USER_ID,
      updatedById: DEMO_USER_ID,
      createdAt: registered,
      erpKey: `code:DMR-C${pad(String(i + 1), 3)}`,
      erpCode: `DMR-C${pad(String(i + 1), 3)}`,
      erpSource: "ERP",
      erpName: name.toLocaleUpperCase("en-US"),
      erpPhone: tel,
      erpPhone2: chance(0.3) ? phone() : null,
      erpEmail: email,
      erpClass1: cls,
      erpClass2: chance(0.5) ? pick(["VIP", "STANDARD", "PROJECT"]) : null,
      erpCurrency: "TL",
      erpDebit: chance(0.6) ? int(2, 240) * 500 : 0,
      erpCredit: chance(0.4) ? int(1, 40) * 500 : 0,
      erpCheque: chance(0.2) ? int(1, 10) * 1000 : null,
      erpFixedDiscount: pick([0, 3, 5, 7.5]),
      erpLastCollection: daysAgo(int(5, 200)),
      erpAddress: `Sample St. No:${int(1, 60)}, ${province.name}`,
      erpTaxOffice: pick(TAX_OFFICE),
      erpTaxNo: fakeTaxNo(i),
      erpTurnover: int(80, 4200) * 1000,
      erpRegisteredAt: registered,
      erpDueDays: pick([15, 30, 45, 60]),
      erpOverdueDays: overdue ? int(5, 120) : 0,
      erpOverdueBalance: overdue ? int(5, 90) * 1000 : 0,
      erpContact: contact,
      erpPriceList: pick(["List 2026-1", "List 2026-2", null]),
      erpSyncedAt: daysAgo(int(0, 3)),
      erpMissingSince: i === 41 ? daysAgo(6) : null, // one record as a "missing in ERP" example
    });
  }
  await db.customer.createMany({ data: customerRows });
  counts.customers = customerRows.length;

  // 5) Suppliers (~25)
  const supplierRows: Prisma.SupplierCreateManyInput[] = [];
  const supplierRefs: { id: string; idx: number; name: string }[] = [];
  for (let i = 0; i < 25; i++) {
    let name = `${pick(ADJ)} ${pick(SUPPLIER_TYPE)}`;
    while (usedNames.has(name)) name = `${pick(ADJ)} ${pick(SUPPLIER_TYPE)} ${int(2, 9)}`;
    usedNames.add(name);
    const province = PROVINCES[(i * 3 + 7) % PROVINCES.length];
    const registered = daysAgo(int(200, 1000));
    const id = `td${pad(String(i + 1), 6)}`;
    supplierRefs.push({ id, idx: i + 1, name });
    supplierRows.push({
      id,
      name,
      notes: chance(0.4) ? "Sample supplier: payment terms are net 30 (demo data)." : null,
      updatedById: chance(0.5) ? DEMO_USER_ID : null,
      createdAt: registered,
      erpKey: `code:DMR-S${pad(String(i + 1), 3)}`,
      erpCode: `DMR-S${pad(String(i + 1), 3)}`,
      erpSource: "ERP",
      erpName: name.toLocaleUpperCase("en-US"),
      erpPhone: phone(),
      erpEmail: `supplier${i + 1}@example.com`,
      erpClass1: pick(["MAIN SUPPLIER", "DOMESTIC", "IMPORTER"]),
      erpCurrency: "TL",
      erpDebit: chance(0.5) ? int(2, 120) * 500 : 0,
      erpCredit: chance(0.3) ? int(1, 20) * 500 : 0,
      erpFixedDiscount: pick([0, 2, 4]),
      erpLastCollection: daysAgo(int(3, 150)),
      erpAddress: `Industrial Estate, Block ${int(1, 20)}, ${province.name}`,
      erpTaxOffice: pick(TAX_OFFICE),
      erpTaxNo: fakeTaxNo(i + 100),
      erpTurnover: int(120, 3600) * 1000,
      erpRegisteredAt: registered,
      erpDueDays: pick([30, 45, 60]),
      erpOverdueDays: chance(0.2) ? int(5, 60) : 0,
      erpOverdueBalance: chance(0.2) ? int(2, 40) * 1000 : 0,
      erpContact: `${pick(FIRST)} ${pick(LAST)}`,
      erpSyncedAt: daysAgo(int(0, 4)),
    });
  }
  await db.supplier.createMany({ data: supplierRows });
  counts.suppliers = supplierRows.length;

  // 6) Jobs (~120) — all statuses represented
  const jobRows: Prisma.JobCreateManyInput[] = [];
  for (let i = 0; i < 120; i++) {
    const c = pick(customerRefs);
    const p = pick(CATALOG);
    const qty = int(1, 12);
    jobRows.push({
      customerId: c.id,
      date: daysAgo(int(0, 540)),
      product: p.name,
      quantity: qty,
      amount: Math.round(p.price * qty * (0.9 + rnd() * 0.25)),
      status: pick(JOB_STATUS_POOL),
      note: chance(0.4) ? "Sample job record (demo data)." : null,
      createdById: DEMO_USER_ID,
      updatedById: DEMO_USER_ID,
    });
  }
  await db.job.createMany({ data: jobRows });
  counts.jobs = jobRows.length;

  // 7) Sales (~400 documents + lines) — last 18 months, mostly TL, a few USD/EUR
  const saleRows: Prisma.SaleCreateManyInput[] = [];
  const saleItemRows: Prisma.SaleItemCreateManyInput[] = [];
  for (let i = 0; i < 400; i++) {
    const saleId = `sl${pad(String(i + 1), 6)}`;
    const c = pick(customerRefs);
    const date = daysAgo(int(1, 545));
    const currency = rnd() < 0.93 ? "TL" : rnd() < 0.6 ? "USD" : "EUR";
    const rate = currency === "TL" ? null : currency === "USD" ? 32.4 + rnd() * 2 : 35.6 + rnd() * 2;
    const itemCount = int(1, 4);
    const items = Array.from({ length: itemCount }, () => {
      const p = pick(CATALOG);
      const qty = int(1, 10);
      const unit = currency === "TL" ? p.price : Math.max(1, Math.round(p.price / 33));
      return { name: p.name, category: p.category, qty, unit, discount: chance(0.3) ? Math.round(unit * qty * 0.05) : 0 };
    });
    const gross = items.reduce((s, it) => s + it.unit * it.qty, 0);
    const discount = items.reduce((s, it) => s + it.discount, 0);
    const net = Math.max(0, gross - discount);
    const vat = Math.round(net * 0.2 * 100) / 100;
    saleRows.push({
      id: saleId,
      erpKey: `sale:SPR-${pad(String(i + 1), 5)}|${date.toISOString().slice(0, 10)}`,
      customerId: c.id,
      customerMatch: "code",
      customerName: c.name,
      taxNo: fakeTaxNo(c.idx - 1),
      customerCode: `DMR-C${pad(String(c.idx), 3)}`,
      customerEmail: c.email,
      customerPhone: c.phone,
      address: `Sample St. No:${int(1, 60)}, ${c.city}`,
      city: c.city,
      class1: c.class1,
      date,
      dueDate: daysFrom(date, pick([15, 30, 45])),
      shipDate: daysFrom(date, int(1, 10)),
      orderNo: `SPR-${pad(String(i + 1), 5)}`,
      orderDate: daysFrom(date, -int(3, 20)),
      documentNo: `SPR-${pad(String(i + 1), 5)}`,
      status: "Invoiced",
      source: "ERP",
      cargo: pick(["Sample Cargo", "Specimen Cargo", null]),
      isReturn: chance(0.04),
      createdByErp: "Demo",
      warehouse: pick(["Main", "Sample Warehouse"]),
      currency,
      exchangeRate: rate,
      costAmount: chance(0.3) ? Math.round(net * 0.55) : null,
      grossAmount: gross,
      discount,
      netAmount: net,
      vatAmount: vat,
      totalAmount: Math.round((net + vat) * 100) / 100,
      erpSyncedAt: daysAgo(int(0, 3)),
    });
    items.forEach((it, k) => {
      const lineNet = it.unit * it.qty - it.discount;
      const lineVat = Math.round(lineNet * 0.2 * 100) / 100;
      const catalogIdx = CATALOG.findIndex((c2) => c2.name === it.name);
      saleItemRows.push({
        saleId,
        line: k + 1,
        productName: it.name,
        productCode: `P-${pad(String(catalogIdx + 1), 3)}`,
        category: it.category,
        warehouse: "Main",
        quantity: it.qty,
        unit: "pcs",
        unitPrice: it.unit,
        grossAmount: it.unit * it.qty,
        discountRate: it.discount ? 5 : null,
        discount: it.discount,
        netAmount: lineNet,
        vatRate: 20,
        vatAmount: lineVat,
        total: Math.round((lineNet + lineVat) * 100) / 100,
      });
    });
  }
  await db.sale.createMany({ data: saleRows });
  await db.saleItem.createMany({ data: saleItemRows });
  counts.sales = saleRows.length;
  counts.saleItems = saleItemRows.length;

  // 8) Purchases (~80 documents + lines)
  const purchaseRows: Prisma.PurchaseCreateManyInput[] = [];
  const purchaseItemRows: Prisma.PurchaseItemCreateManyInput[] = [];
  for (let i = 0; i < 80; i++) {
    const purchaseId = `al${pad(String(i + 1), 6)}`;
    const s = pick(supplierRefs);
    const date = daysAgo(int(1, 545));
    const currency = rnd() < 0.9 ? "TL" : "USD";
    const rate = currency === "TL" ? null : 31.8 + rnd() * 2;
    const items = Array.from({ length: int(1, 4) }, () => {
      const unit = currency === "TL" ? int(3, 90) * 50 : int(2, 30);
      const qty = int(1, 40);
      return { name: pick(SUPPLY_ITEMS), qty, unit, discount: chance(0.2) ? Math.round(unit * qty * 0.03) : 0 };
    });
    const gross = items.reduce((sum, it) => sum + it.unit * it.qty, 0);
    const discount = items.reduce((sum, it) => sum + it.discount, 0);
    const net = Math.max(0, gross - discount);
    const vat = Math.round(net * 0.2 * 100) / 100;
    purchaseRows.push({
      id: purchaseId,
      erpKey: `purchase:PO-${pad(String(i + 1), 5)}|${date.toISOString().slice(0, 10)}`,
      supplierId: s.id,
      supplierMatch: "code",
      supplierName: s.name,
      supplierTaxNo: fakeTaxNo(s.idx + 99),
      supplierCode: `DMR-S${pad(String(s.idx), 3)}`,
      date,
      dueDate: daysFrom(date, pick([30, 45])),
      documentNo: `PO-${pad(String(i + 1), 5)}`,
      status: "Invoiced",
      isReturn: chance(0.05),
      createdByErp: "Demo",
      warehouse: "Main",
      currency,
      exchangeRate: rate,
      grossAmount: gross,
      discount,
      netAmount: net,
      vatAmount: vat,
      totalAmount: Math.round((net + vat) * 100) / 100,
      erpSyncedAt: daysAgo(int(0, 4)),
    });
    items.forEach((it, k) => {
      const lineNet = it.unit * it.qty - it.discount;
      const lineVat = Math.round(lineNet * 0.2 * 100) / 100;
      purchaseItemRows.push({
        purchaseId,
        line: k + 1,
        productName: it.name,
        productCode: `RM-${pad(String(i + 1), 4)}`,
        category: "Raw Material",
        warehouse: "Main",
        quantity: it.qty,
        unit: "pcs",
        unitPrice: it.unit,
        grossAmount: it.unit * it.qty,
        discount: it.discount,
        netAmount: lineNet,
        vatRate: 20,
        vatAmount: lineVat,
        total: Math.round((lineNet + lineVat) * 100) / 100,
      });
    });
  }
  await db.purchase.createMany({ data: purchaseRows });
  await db.purchaseItem.createMany({ data: purchaseItemRows });
  counts.purchases = purchaseRows.length;
  counts.purchaseItems = purchaseItemRows.length;

  // 9) Dealers (~30) — province center coordinates, some linked to customers
  const dealerRows: Prisma.DealerCreateManyInput[] = [];
  for (let i = 0; i < 30; i++) {
    const province = PROVINCES[(i * 2 + 3) % PROVINCES.length];
    const linked = i % 2 === 0 ? customerRefs[(i * 2) % customerRefs.length] : null;
    const name = `Sample Auto ${province.name}`;
    dealerRows.push({
      id: `by${pad(String(i + 1), 6)}`,
      importKey: `dealer:demo-${i + 1}`,
      name,
      title: `${pick(ADJ)} Equipment Ltd. (${province.name})`,
      city: province.name,
      district: pick(["Central", "Specimen", "Sample District", "Demo"]),
      address: `Industrial Ave. No:${int(1, 50)}, ${province.name}`,
      phone: phone(),
      contact: `${pick(FIRST)} ${pick(LAST)}`,
      lat: province.lat + (rnd() - 0.5) * 0.08,
      lng: province.lng + (rnd() - 0.5) * 0.08,
      geoSource: "province-center",
      geoAccuracy: "city",
      customerId: linked?.id ?? null,
      customerMatch: linked ? pick(["phone", "name"]) : null,
      notes: chance(0.3) ? "Sample dealer record (demo data)." : null,
      active: chance(0.9),
    });
  }
  await db.dealer.createMany({ data: dealerRows });
  counts.dealers = dealerRows.length;

  // 10) Bot reports (~12 Markdown reports)
  const reportRows: Prisma.ReportCreateManyInput[] = [];
  let reportSeq = 0;
  for (const [slug, reports] of Object.entries(REPORT_TEMPLATES)) {
    const botId = botIdBySlug.get(slug);
    if (!botId) continue;
    for (const r of reports) {
      reportRows.push({
        id: `rp${pad(String(++reportSeq), 6)}`,
        botId,
        title: r.title,
        body: r.body,
        tags: r.tags,
        reportDate: daysAgo(int(0, 28) + (reportSeq % 3) * 0.5),
        createdAt: daysAgo(int(0, 28) + (reportSeq % 3) * 0.5),
      });
    }
  }
  await db.report.createMany({ data: reportRows });
  counts.reports = reportRows.length;

  // 11) A few chats for the demo user (with the canned demo reply)
  const chatScripts: { messages: { role: "user" | "bot"; text: string; page: string | null }[] }[] = [
    {
      messages: [
        { role: "user", text: "Hi! Where can I see the sales data in this dashboard?", page: "/" },
        { role: "bot", text: CHAT_DEMO_REPLY, page: null },
        { role: "user", text: "And how do I open the per-customer revenue analysis?", page: "/" },
        { role: "bot", text: CHAT_DEMO_REPLY, page: null },
      ],
    },
    {
      messages: [
        { role: "user", text: "I want to change the period filter in the Analytics tab.", page: "/analytics" },
        { role: "bot", text: CHAT_DEMO_REPLY, page: null },
      ],
    },
  ];
  const conversationRows: Prisma.ChatConversationCreateManyInput[] = [];
  const chatMessageRows: Prisma.ChatMessageCreateManyInput[] = [];
  chatScripts.forEach((script, i) => {
    const convId = `cv${pad(String(i + 1), 6)}`;
    const createdAt = daysAgo(2 + i);
    conversationRows.push({
      id: convId,
      userId: DEMO_USER_ID,
      userName: "Demo User",
      createdAt,
      updatedAt: new Date(createdAt.getTime() + script.messages.length * 120_000),
    });
    script.messages.forEach((m, k) => {
      chatMessageRows.push({
        id: `cm${pad(String(i * 10 + k + 1), 6)}`,
        conversationId: convId,
        role: m.role,
        text: m.text,
        page: m.page,
        createdAt: new Date(createdAt.getTime() + k * 120_000),
      });
    });
  });
  await db.chatConversation.createMany({ data: conversationRows });
  await db.chatMessage.createMany({ data: chatMessageRows });
  counts.conversations = conversationRows.length;
  counts.chatMessages = chatMessageRows.length;

  // 12) Sample ERP import records (for the "Last ERP import" notes)
  const importBase: { kind: ErpKind; fileName: string; rows: number }[] = [
    { kind: "MUSTERI", fileName: "sample-customers.xlsx", rows: 60 },
    { kind: "TEDARIKCI", fileName: "sample-suppliers.xlsx", rows: 25 },
    { kind: "ALIS", fileName: "sample-purchases.xlsx", rows: 80 },
    { kind: "SATIS", fileName: "sample-sales.xlsx", rows: 400 },
  ];
  const importRows: Prisma.ErpImportCreateManyInput[] = importBase.map((r, i) => ({
    kind: r.kind,
    fileName: r.fileName,
    reportDate: daysAgo(1),
    rows: r.rows,
    created: r.rows,
    updated: 0,
    unchanged: 0,
    linked: 0,
    missing: 0,
    skipped: 0,
    createdAt: daysAgo(1 + i * 0.1),
    userId: DEMO_USER_ID,
  }));
  await db.erpImport.createMany({ data: importRows });
  counts.erpImports = importRows.length;

  return counts;
}
