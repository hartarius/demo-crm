/**
 * DEMO VERİSİ — tamamen kurgusal örnek kayıtlar.
 * ------------------------------------------------
 * resetDemoData(prisma): tüm uygulama tablolarını temizler ve aşağıdaki örnek veriyi yeniden üretir:
 *   ~60 müşteri, ~25 tedarikçi, ~120 iş, ~400 satış belgesi (+kalemler), ~80 alış belgesi (+kalemler),
 *   ~30 bayi, genel botlar ve ~12 örnek rapor, demo kullanıcısı için sohbetler.
 * Tüm adlar/e-postalar/telefonlar sahtedir (örnek: "Örnek Lojistik Ltd. Şti.", @example.com, 0555 000 xx xx).
 * Rastgelelik tohumlu (deterministik) olduğu için her çalıştırmada benzer bir veri seti oluşur.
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

// --- Tohumlu rastgelelik (deterministik) --------------------------------------------------------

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

// --- İl merkezleri (İzmir hariç) ---------------------------------------------------------------

type IlProps = { p: number; n: string; c: [number, number] };
const FEATURES = (provincesGeo as unknown as { features: { properties: IlProps }[] }).features;
const PROVINCES: { name: string; lat: number; lng: number }[] = FEATURES
  .map((f) => ({ name: f.properties.n, lat: f.properties.c[0], lng: f.properties.c[1] }))
  .filter((p) => p.name !== "İzmir");

// --- Kurgusal ad malzemeleri -------------------------------------------------------------------

const ADJ = ["Örnek", "Deneme", "Numune", "Mavi Kuş", "Yeşil Vadi", "Kuzey Yıldızı", "Güneş", "Ay Işığı", "Deniz Yıldızı", "Kurgu", "Test", "Birinci Numune"] as const;
const SECTOR = [
  "Lojistik Ltd. Şti.", "Yapı A.Ş.", "Turizm (Örnek)", "Oto Sanayi (Örnek)", "Kargo Ltd.", "Rent A Car (Örnek)",
  "Belediye Fen İşleri (Örnek)", "Ekipman A.Ş.", "Dağıtım Ltd. Şti.", "Market Zinciri (Örnek)",
] as const;
const SUPPLIER_TYPE = [
  "Metal Sanayi (Örnek)", "Plastik A.Ş. (Örnek)", "Alüminyum Ltd. (Örnek)", "Boya ve Kaplama (Örnek)",
  "Elektrik A.Ş. (Örnek)", "Ambalaj Sanayi (Örnek)", "Kablo Ltd. (Örnek)", "Kimya A.Ş. (Örnek)",
  "Cam Sanayi (Örnek)", "Makine Ltd. (Örnek)",
] as const;
const FIRST = ["Ayşe", "Mehmet", "Zeynep", "Ali", "Fatma", "Emre", "Elif", "Hasan", "Merve", "Deniz", "Can", "Gül"] as const;
const LAST = ["Örnek", "Deneme", "Numune", "Kurgu", "Test", "Denemeoğlu"] as const;
const CLASS1 = ["BAYİ", "PERAKENDE", "TOPTAN", "KURUMSAL"] as const;
const TAX_OFFICE = ["Örnek V.D.", "Numune V.D.", "Deneme V.D.", "Merkez V.D. (Örnek)"] as const;
const SOURCE = ["Fuar (örnek)", "Web sitesi formu (örnek)", "Bayi başvurusu (örnek)", "İhale (örnek)", "Tavsiye (örnek)"] as const;
const JOB_STATUS_POOL = ["TEKLIF", "TEKLIF", "SIPARIS", "SIPARIS", "URETIMDE", "URETIMDE", "TESLIM_EDILDI", "TESLIM_EDILDI", "IPTAL"] as const;
const fakeTaxNo = (i: number) => ("0000000000" + String(i + 1)).slice(-10); // bariz sahte: 00000000xx
const phone = () => `0555 000 ${int(10, 99)} ${int(10, 99)}`;

// --- Ürün kataloğu (demo sınıflandırması ile birebir uyumlu) ----------------------------------------

export const CATALOG: { name: string; category: string; price: number }[] = [
  // Tavan Sistemi
  { name: "Tavan Sistemi Fiat Doblo", category: "Tavan Sistemi", price: 9800 },
  { name: "Tavan Sistemi Fiat Doblo (İthal)", category: "Tavan Sistemi", price: 12400 },
  { name: "Tavan Sistemi Ford Transit", category: "Tavan Sistemi", price: 11500 },
  { name: "Tavan Sistemi Ford Transit Yerli", category: "Tavan Sistemi", price: 10250 },
  { name: "Tavan Sistemi Renault Kangoo", category: "Tavan Sistemi", price: 9400 },
  { name: "Tavan Sistemi Volkswagen Caddy", category: "Tavan Sistemi", price: 10900 },
  { name: "Tavan Sistemi Peugeot Partner", category: "Tavan Sistemi", price: 10150 },
  { name: "Tavan Sistemi Citroën Berlingo", category: "Tavan Sistemi", price: 10300 },
  { name: "Tavan Sistemi Opel Combo", category: "Tavan Sistemi", price: 10650 },
  { name: "Tavan Sistemi Mercedes Sprinter", category: "Tavan Sistemi", price: 13800 },
  { name: "Tavan Sistemi Toyota Hilux", category: "Tavan Sistemi", price: 12750 },
  { name: "Tavan Sistemi Hyundai H100", category: "Tavan Sistemi", price: 9900 },
  // Taşıyıcı
  { name: "Bisiklet Taşıyıcı 3'lü", category: "Taşıyıcı", price: 4650 },
  { name: "Bisiklet Taşıyıcı 2'li", category: "Taşıyıcı", price: 3850 },
  { name: "Kayak Taşıyıcı", category: "Taşıyıcı", price: 3200 },
  { name: "Kano Taşıyıcı", category: "Taşıyıcı", price: 5400 },
  { name: "Yük Kutusu 420L", category: "Taşıyıcı", price: 15900 },
  { name: "Yük Kutusu 350L", category: "Taşıyıcı", price: 13400 },
  { name: "Platform 150x120", category: "Taşıyıcı", price: 7200 },
  { name: "Motosiklet Taşıyıcı", category: "Taşıyıcı", price: 6100 },
  { name: "Özel Üretim Taşıyıcı", category: "Taşıyıcı", price: 8800 },
  // Yedek Parça
  { name: "Kilit Seti", category: "Yedek Parça", price: 850 },
  { name: "Bağlantı Kiti", category: "Yedek Parça", price: 1200 },
  { name: "Ayak Seti", category: "Yedek Parça", price: 1650 },
  { name: "Kayış Seti", category: "Yedek Parça", price: 950 },
  { name: "LED Aydınlatma Seti", category: "Yedek Parça", price: 2100 },
  { name: "Kablo Seti", category: "Yedek Parça", price: 640 },
  { name: "Muhtelif Malzeme", category: "Yedek Parça", price: 380 },
  // Bağlantı Aparatı
  { name: "Bağlantı Aparatı", category: "Bağlantı Aparatı", price: 1450 },
  { name: "Yükseltme Aparatı 50mm", category: "Bağlantı Aparatı", price: 980 },
  // Kapak & Ek Donanım
  { name: "Yük Kutusu Kapağı", category: "Kapak & Ek Donanım", price: 2300 },
  { name: "Rüzgarlık", category: "Kapak & Ek Donanım", price: 1750 },
  { name: "Torba Tutucu", category: "Kapak & Ek Donanım", price: 560 },
  // Hizmet & Montaj
  { name: "Montaj Hizmeti", category: "Hizmet", price: 1500 },
  { name: "Kargo", category: "Hizmet", price: 450 },
  { name: "Tamir & Bakım", category: "Hizmet", price: 2600 },
  { name: "Danışmanlık Hizmeti", category: "Hizmet", price: 3000 },
  // Diğer
  { name: "Diğer Ürün", category: "Diğer", price: 700 },
];

const SUPPLY_ITEMS = [
  "Çelik Profil (Örnek)", "Alüminyum Profil", "Toz Boya (Kova)", "Kablo Metresi", "Ayak Grubu",
  "Kilit Mekanizması", "Paketleme Malzemesi", "Plastik Kapak", "Vida ve Somun Seti", "Lastik Takoz",
] as const;

// --- Örnek bot raporları (Markdown + tablo) ----------------------------------------------------

const REPORT_TEMPLATES: Record<string, { title: string; tags: string[]; body: string }[]> = {
  "crm-botu": [
    {
      title: "Aylık satış özeti (demo)",
      tags: ["satış", "özet"],
      body: `## Aile bazında satış

Bu rapor örnek verilerle üretilmiştir; gerçek analizler **Analizler** sekmesindedir.

| Ürün ailesi | Adet | Ciro (₺) |
|---|---:|---:|
| Tavan Sistemi | 142 | 1.548.000 |
| Taşıyıcı | 96 | 712.400 |
| Yedek Parça | 210 | 264.500 |
| Hizmet & Montaj | 88 | 141.200 |
| Kapak & Ek Donanım | 34 | 61.900 |

**Not:** Tavan sistemi satışları bu ay %12 arttı. En çok satan model Fiat Doblo oldu.`,
    },
    {
      title: "Bu ayın öne çıkan ürünleri (demo)",
      tags: ["satış", "ürün"],
      body: `## En çok satan ürünler

| Ürün | Adet | Ciro (₺) |
|---|---:|---:|
| Tavan Sistemi Fiat Doblo | 28 | 274.400 |
| Yük Kutusu 420L | 19 | 302.100 |
| Bisiklet Taşıyıcı 3'lü | 17 | 79.050 |
| Montaj Hizmeti | 41 | 61.500 |

Örnek veri — demo raporu.`,
    },
    {
      title: "Bayi satış sıralaması (demo)",
      tags: ["satış", "bayi"],
      body: `## Bayi sıralaması

| Bayi | Şehir | Ciro (₺) | Fatura |
|---|---|---:|---:|
| Örnek Oto Ankara | Ankara | 412.300 | 38 |
| Örnek Oto Bursa | Bursa | 286.700 | 24 |
| Numune Ekipman Konya | Konya | 198.400 | 17 |

Detaylar **Bayiler** sayfasında.`,
    },
  ],
  "pazar-arastirma": [
    {
      title: "Tavan sistemi pazar önizlemesi (demo)",
      tags: ["pazar"],
      body: `## Pazar görünümü

| Segment | Pay (%) | Not |
|---|---:|---|
| Ticari filo | 42 | En hızlı büyüyen segment |
| Bireysel | 31 | Mevsimsel artış ilkbaharda |
| Kurumsal ihale | 18 | Kamu tedarikleri |
| Diğer | 9 | — |

Kurgusal araştırma notudur; gerçek veri içermez.`,
    },
    {
      title: "Rakip fiyat karşılaştırması (kurgu)",
      tags: ["pazar", "fiyat"],
      body: `## Fiyat karşılaştırması

| Ürün | Biz (₺) | Rakip A (₺) | Rakip B (₺) |
|---|---:|---:|---:|
| Tavan Sistemi Fiat Doblo | 9.800 | 10.400 | 9.600 |
| Bisiklet Taşıyıcı 3'lü | 4.650 | 4.900 | 4.500 |
| Yük Kutusu 420L | 15.900 | 16.800 | 15.400 |

Tüm rakip fiyatları kurgusaldır.`,
    },
    {
      title: "İhracat potansiyeli notu (kurgu)",
      tags: ["pazar", "ihracat"],
      body: `## İhracat notu

Komşu pazarlarda tavan sistemi talebinin büyüdüğü gözlemleniyor (kurgu senaryo).

| Pazar | Talep artışı (%) | Gözetim |
|---|---:|---|
| Pazar A | 18 | Düşük |
| Pazar B | 11 | Orta |
| Pazar C | 7 | Yüksek |

Demo içeriğidir; gerçek pazar araştırması değildir.`,
    },
  ],
  "seo-analiz": [
    {
      title: "Site denetimi özeti (demo)",
      tags: ["seo"],
      body: `## Denetim skorları

| Kriter | Ağırlık | Puan |
|---|---:|---:|
| Teknik SEO | 30 | 26 |
| İçerik | 25 | 19 |
| Hız | 20 | 14 |
| Mobil uyum | 15 | 13 |
| Bağlantılar | 10 | 7 |

Toplam skor 79/100 — örnek denetim.`,
    },
    {
      title: "Arama trendleri (örnek)",
      tags: ["seo", "trend"],
      body: `## Öne çıkan arama terimleri

| Terim | Görüntüleme | Tıklama |
|---|---:|---:|
| tavan sistemi | 4.820 | 612 |
| bisiklet taşıyıcı | 3.140 | 401 |
| yük kutusu | 2.960 | 388 |
| montaj hizmeti | 1.120 | 204 |

Örnek veridir.`,
    },
  ],
  "ihale-takip": [
    {
      title: "Açık ihale taraması (demo)",
      tags: ["ihale"],
      body: `## Uygunluk öncelikli ihaleler

| İhale | Kurum | Son teklif | Uygunluk |
|---|---|---|---|
| TH-2026-014 | Örnek Belediyesi | 12.12.2026 | Yüksek |
| TH-2026-021 | Numune Fen İşleri | 18.12.2026 | Orta |
| TH-2026-032 | Deneme Holding | 26.12.2026 | Düşük |

Tüm ihale kayıtları kurgusaldır.`,
    },
    {
      title: "Sonuçlanan ihaleler (örnek)",
      tags: ["ihale", "sonuç"],
      body: `## Geçmiş taramalar

| Dönem | Taranan | Uygun | Teklif verilen |
|---|---:|---:|---:|
| Kasım 2026 | 148 | 12 | 3 |
| Ekim 2026 | 131 | 9 | 2 |
| Eylül 2026 | 122 | 11 | 4 |

Örnek veri.`,
    },
  ],
  "tesvik-takip": [
    {
      title: "Destek ve hibe takvimi (demo)",
      tags: ["teşvik"],
      body: `## Yaklaşan destek programları

| Program | Başvuru sonu | Tahmini destek |
|---|---|---:|
| Örnek Kalkınma Desteği | 15.12.2026 | 500.000 ₺ |
| Numune Ar-Ge Hibesi | 31.12.2026 | 250.000 ₺ |
| Deneme İhracat Desteği | 20.01.2027 | 120.000 ₺ |

Program adları ve tutarlar kurgusaldır.`,
    },
    {
      title: "Örnek destek programları (kurgu)",
      tags: ["teşvik", "rapor"],
      body: `## Destek uyum tablosu

| Program | Uyum (%) | Gerekli belge |
|---|---:|---|
| Program A | 82 | Faaliyet raporu |
| Program B | 64 | Bütçe tablosu |
| Program C | 41 | Sertifika |

Demo içeriğidir.`,
    },
  ],
};

// --- Ana işlev ----------------------------------------------------------------------------------

const TRUNCATE_TABLES = [
  '"Session"', '"LoginAttempt"', '"ChatAttachment"', '"ChatMessage"', '"ChatConversation"',
  '"Report"', '"ApiKey"', '"Bot"', '"ErpImport"', '"PurchaseItem"', '"Purchase"', '"SaleItem"',
  '"Sale"', '"Job"', '"Dealer"', '"Customer"', '"Supplier"', '"User"',
].join(", ");

export const DEMO_USER_ID = "us000001";

export async function resetDemoData(db: PrismaClient): Promise<DemoCounts> {
  // 1) Tüm uygulama tablolarını temizle (migration tablosu hariç).
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${TRUNCATE_TABLES} RESTART IDENTITY CASCADE`);

  const counts: DemoCounts = {
    users: 0, bots: 0, customers: 0, suppliers: 0, jobs: 0, sales: 0, saleItems: 0,
    purchases: 0, purchaseItems: 0, dealers: 0, reports: 0, conversations: 0, chatMessages: 0, erpImports: 0,
  };

  // 2) Kullanıcılar (demo hesabı + kurgusal ekip; ekip parolları rastgele ve hiçbir yerde yazılmaz)
  const userRows: Prisma.UserCreateManyInput[] = [
    {
      id: DEMO_USER_ID,
      email: "demo@example.com",
      name: "Demo Kullanıcı",
      role: "ADMIN",
      passwordHash: await bcrypt.hash("demo1234", 12),
      lastLoginAt: daysAgo(0.02),
      lastSeenAt: daysAgo(0.005),
      createdAt: daysAgo(400),
    },
    {
      id: "us000002", email: "elif.ornek@example.com", name: "Elif Örnek", role: "MANAGER",
      passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url") + "7", 12),
      lastLoginAt: daysAgo(int(1, 20)), lastSeenAt: daysAgo(int(0, 4)), createdAt: daysAgo(int(100, 380)),
    },
    {
      id: "us000003", email: "burak.deneme@example.com", name: "Burak Deneme", role: "MANAGER",
      passwordHash: await bcrypt.hash(randomBytes(24).toString("base64url") + "7", 12),
      lastLoginAt: daysAgo(int(1, 20)), lastSeenAt: daysAgo(int(0, 6)), createdAt: daysAgo(int(100, 380)),
    },
    {
      id: "us000004", email: "zeynep.numune@example.com", name: "Zeynep Numune", role: "ADMIN",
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

  // 3) Botlar
  const botRows: Prisma.BotCreateManyInput[] = DEFAULT_BOTS.map((b, i) => ({
    ...b, id: `bt${pad(String(i + 1), 6)}`, createdAt: daysAgo(400 - i),
  }));
  await db.bot.createMany({ data: botRows });
  counts.bots = botRows.length;
  const botIdBySlug = new Map(botRows.map((b) => [b.slug, b.id as string]));

  // 4) Müşteriler (~60) — hepsi bariz örnek veri; ERP cari alanları sahte değerlerle dolu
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
      notes: chance(0.5) ? "Örnek kayıt: filo talepleri için dönemsel alım yapar (demo verisi)." : null,
      isSample: true,
      importBatch: "demo-veri",
      createdById: DEMO_USER_ID,
      updatedById: DEMO_USER_ID,
      createdAt: registered,
      erpKey: `kod:DMR-C${pad(String(i + 1), 3)}`,
      erpCode: `DMR-C${pad(String(i + 1), 3)}`,
      erpSource: "ERP",
      erpName: name.toLocaleUpperCase("tr-TR"),
      erpPhone: tel,
      erpPhone2: chance(0.3) ? phone() : null,
      erpEmail: email,
      erpClass1: cls,
      erpClass2: chance(0.5) ? pick(["VIP", "STANDART", "PROJE"]) : null,
      erpCurrency: "TL",
      erpDebit: chance(0.6) ? int(2, 240) * 500 : 0,
      erpCredit: chance(0.4) ? int(1, 40) * 500 : 0,
      erpCheque: chance(0.2) ? int(1, 10) * 1000 : null,
      erpFixedDiscount: pick([0, 3, 5, 7.5]),
      erpLastCollection: daysAgo(int(5, 200)),
      erpAddress: `Örnek Mah. No:${int(1, 60)} ${province.name}`,
      erpTaxOffice: pick(TAX_OFFICE),
      erpTaxNo: fakeTaxNo(i),
      erpTurnover: int(80, 4200) * 1000,
      erpRegisteredAt: registered,
      erpDueDays: pick([15, 30, 45, 60]),
      erpOverdueDays: overdue ? int(5, 120) : 0,
      erpOverdueBalance: overdue ? int(5, 90) * 1000 : 0,
      erpContact: contact,
      erpPriceList: pick(["Liste 2026-1", "Liste 2026-2", null]),
      erpSyncedAt: daysAgo(int(0, 3)),
      erpMissingSince: i === 41 ? daysAgo(6) : null, // bir kayıt "ERP'de yok" örneği
    });
  }
  await db.customer.createMany({ data: customerRows });
  counts.customers = customerRows.length;

  // 5) Tedarikçiler (~25)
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
      notes: chance(0.4) ? "Örnek tedarikçi: ödeme şartları 30 gün vadeli (demo verisi)." : null,
      updatedById: chance(0.5) ? DEMO_USER_ID : null,
      createdAt: registered,
      erpKey: `kod:DMR-T${pad(String(i + 1), 3)}`,
      erpCode: `DMR-T${pad(String(i + 1), 3)}`,
      erpSource: "ERP",
      erpName: name.toLocaleUpperCase("tr-TR"),
      erpPhone: phone(),
      erpEmail: `tedarik${i + 1}@example.com`,
      erpClass1: pick(["ANA TEDARİKÇİ", "YERLİ", "İTHALATÇI"]),
      erpCurrency: "TL",
      erpDebit: chance(0.5) ? int(2, 120) * 500 : 0,
      erpCredit: chance(0.3) ? int(1, 20) * 500 : 0,
      erpFixedDiscount: pick([0, 2, 4]),
      erpLastCollection: daysAgo(int(3, 150)),
      erpAddress: `Sanayi Sit. Blok ${int(1, 20)} ${province.name}`,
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

  // 6) İşler (~120) — tüm durumlar temsil edilir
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
      note: chance(0.4) ? "Örnek iş kaydı (demo verisi)." : null,
      createdById: DEMO_USER_ID,
      updatedById: DEMO_USER_ID,
    });
  }
  await db.job.createMany({ data: jobRows });
  counts.jobs = jobRows.length;

  // 7) Satışlar (~400 belge + kalemler) — son 18 ay, ağırlıkla TL, birkaç USD/EUR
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
      erpKey: `satis:SPR-${pad(String(i + 1), 5)}|${date.toISOString().slice(0, 10)}`,
      customerId: c.id,
      customerMatch: "kod",
      customerName: c.name,
      taxNo: fakeTaxNo(c.idx - 1),
      customerCode: `DMR-C${pad(String(c.idx), 3)}`,
      customerEmail: c.email,
      customerPhone: c.phone,
      address: `Örnek Mah. No:${int(1, 60)} ${c.city}`,
      city: c.city,
      class1: c.class1,
      date,
      dueDate: daysFrom(date, pick([15, 30, 45])),
      shipDate: daysFrom(date, int(1, 10)),
      orderNo: `SPR-${pad(String(i + 1), 5)}`,
      orderDate: daysFrom(date, -int(3, 20)),
      documentNo: `SPR-${pad(String(i + 1), 5)}`,
      status: "Faturalaşmış",
      source: "ERP",
      cargo: pick(["Örnek Kargo", "Numune Kargo", null]),
      isReturn: chance(0.04),
      createdByErp: "Demo",
      warehouse: pick(["Merkez", "Örnek Depo"]),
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
        warehouse: "Merkez",
        quantity: it.qty,
        unit: "Adet",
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

  // 8) Alışlar (~80 belge + kalemler)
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
      erpKey: `alis:AL-${pad(String(i + 1), 5)}|${date.toISOString().slice(0, 10)}`,
      supplierId: s.id,
      supplierMatch: "kod",
      supplierName: s.name,
      supplierTaxNo: fakeTaxNo(s.idx + 99),
      supplierCode: `DMR-T${pad(String(s.idx), 3)}`,
      date,
      dueDate: daysFrom(date, pick([30, 45])),
      documentNo: `AL-${pad(String(i + 1), 5)}`,
      status: "Faturalaşmış",
      isReturn: chance(0.05),
      createdByErp: "Demo",
      warehouse: "Merkez",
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
        productCode: `H-${pad(String(i + 1), 4)}`,
        category: "Hammadde",
        warehouse: "Merkez",
        quantity: it.qty,
        unit: "Adet",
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

  // 9) Bayiler (~30) — il merkez koordinatları, bazıları müşteriye bağlı
  const dealerRows: Prisma.DealerCreateManyInput[] = [];
  for (let i = 0; i < 30; i++) {
    const province = PROVINCES[(i * 2 + 3) % PROVINCES.length];
    const linked = i % 2 === 0 ? customerRefs[(i * 2) % customerRefs.length] : null;
    const name = `Örnek Oto ${province.name}`;
    dealerRows.push({
      id: `by${pad(String(i + 1), 6)}`,
      importKey: `bayi:demo-${i + 1}`,
      name,
      title: `${pick(ADJ)} Ekipman Ltd. Şti. (${province.name})`,
      city: province.name,
      district: pick(["Merkez", "Numune", "Örnek İlçe", "Deneme"]),
      address: `Sanayi Cad. No:${int(1, 50)} ${province.name}`,
      phone: phone(),
      contact: `${pick(FIRST)} ${pick(LAST)}`,
      lat: province.lat + (rnd() - 0.5) * 0.08,
      lng: province.lng + (rnd() - 0.5) * 0.08,
      geoSource: "il-merkezi",
      geoAccuracy: "city",
      customerId: linked?.id ?? null,
      customerMatch: linked ? pick(["telefon", "ad"]) : null,
      notes: chance(0.3) ? "Örnek bayi kaydı (demo verisi)." : null,
      active: chance(0.9),
    });
  }
  await db.dealer.createMany({ data: dealerRows });
  counts.dealers = dealerRows.length;

  // 10) Bot raporları (~12 Markdown rapor)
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

  // 11) Demo kullanıcısı için birkaç sohbet (hazır demo yanıtlarıyla)
  const chatScripts: { messages: { role: "user" | "bot"; text: string; page: string | null }[] }[] = [
    {
      messages: [
        { role: "user", text: "Merhaba! Bu panelde satış verilerini nereden görebilirim?", page: "/" },
        { role: "bot", text: CHAT_DEMO_REPLY, page: null },
        { role: "user", text: "Peki müşteri başına ciro analizini nasıl açarım?", page: "/" },
        { role: "bot", text: CHAT_DEMO_REPLY, page: null },
      ],
    },
    {
      messages: [
        { role: "user", text: "Analizler sekmesinde dönem filtresini değiştirmek istiyorum.", page: "/analizler" },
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
      userName: "Demo Kullanıcı",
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

  // 12) Örnek ERP aktarım kayıtları ("Son ERP aktarımı" notları için)
  const importBase: { kind: ErpKind; fileName: string; rows: number }[] = [
    { kind: "MUSTERI", fileName: "ornek-musteriler.xlsx", rows: 60 },
    { kind: "TEDARIKCI", fileName: "ornek-tedarikciler.xlsx", rows: 25 },
    { kind: "ALIS", fileName: "ornek-alis.xlsx", rows: 80 },
    { kind: "SATIS", fileName: "ornek-satis.xlsx", rows: 400 },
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
