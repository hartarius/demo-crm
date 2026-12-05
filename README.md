# Demo CRM

Herkese açık, tamamen anonim bir **CRM ve rapor paneli** demosu. **Built with Grok / Grok ile geliştirildi.**
A public, fully anonymized CRM and reporting dashboard demo.

Tüm veriler kurgusaldır: müşteriler, tedarikçiler, satışlar, alışlar, bayiler ve bot raporları örnek verilerdir ve her gece otomatik olarak sıfırlanır.
All data is fictional: customers, suppliers, sales, purchases, dealers and bot reports are sample data and are reset automatically every night.

---

## Özellikler / Features

- **Panel (Dashboard):** Bot raporlarının akışı, müşteri işlerinin durumu ve son güncellenen işler.
- **Raporlar:** Genel botlar (Satış Asistanı, Pazar Araştırma, SEO Analiz, İhale Takip, Teşvik Takip) raporlarını listeler; rapordaki sayısal Markdown tabloları otomatik grafiğe dönüşür.
- **Müşteriler ve işler:** Firma, yetkili, telefon/e-posta, şehir, "nereden tanıyoruz" ve notlar; her müşteriye teklif → sipariş → üretim → teslim → iptal durumlarıyla iş kaydı eklenebilir.
- **Bayiler:** Türkiye haritası üzerinde bayi konumları, müşteri eşleştirme ve Excel dışa aktarma.
- **Tedarikçiler ve Alışlar:** ERP (muhasebe yazılımı) kökenli cari bilgiler, alış belgeleri ve kalemleri; para birimleri ayrı toplanır.
- **Analizler:** Ciro, ürün aileleri (Tavan Sistemi, Taşıyıcı, Yedek Parça…), araç marka/model kırılımı, bölgeler, düzenli/kaybedilen müşteriler ve fatura dağılımı grafikleri.
- **Yönetim (yalnızca admin):** Kullanıcılar, botlar, sohbet geçmişi.
- Sohbet baloncuğu, açık/koyu tema, mobil uyumlu arayüz. Türkçe UI.

## Teknoloji / Tech stack

Next.js 15 (App Router, Server Actions) · PostgreSQL + Prisma · Tailwind CSS · Recharts · Framer Motion · Leaflet · exceljs · bcryptjs

## Demo hesabı / Demo credentials

| Alan | Değer |
| --- | --- |
| E-posta | `demo@example.com` |
| Şifre | `demo1234` |

Demo hesabında kullanıcı/bot/anahtar yönetimi ve şifre değiştirme kapalıdır ("Demo hesabında bu işlem kapalı."). Müşteri, iş, bayi ve not ekleme/düzenleme serbesttir; geceleri her şey sıfırlanır.

## Yerelde çalıştırma / Local setup

Gereksinimler: Node.js 20+, bir PostgreSQL veritabanı.

```bash
npm ci                          # bağımlılıklar
cp .env.example .env            # DATABASE_URL ve DIRECT_URL'ü doldurun
npx prisma migrate deploy       # şemayı oluştur
npm run demo:reset              # örnek verileri yükle
npm run dev                     # http://localhost:3000
```

Testler: `npm test` · Tip denetimi: `npx tsc --noEmit`

Örnek verileri elle sıfırlamak için: `npm run demo:reset`

## Vercel + Neon üzerinde yayınlama / Deploy

1. [Neon](https://neon.tech) üzerinde bir veritabanı oluşturun; pooled ve direct bağlantı adreslerini alın.
2. [Vercel](https://vercel.com) üzerinde projeyi import edin ve ortam değişkenlerini girin:
   - `DATABASE_URL` (Neon pooled URL)
   - `DIRECT_URL` (Neon direct URL)
   - `CRON_SECRET` (uzun, rastgele bir değer)
   - `ADMIN_PASSWORD` (isteğe bağlı; boşsa gerçek admin açılmaz)
   - `SESSION_DAYS` (isteğe bağlı, varsayılan 14)
3. Vercel build komutu olarak `npm run vercel-build` kullanılır: migration'lar uygulanır, veritabanı boşsa örnek veriler yüklenir, sonra Next.js derlenir.
4. Gece sıfırlama: `vercel.json` içindeki cron her gün 03:00'te (UTC) `GET /api/cron/reset` çağırır. İstek `Authorization: Bearer <CRON_SECRET>` başlığı taşımak zorundadır.
5. Boş olmayan bir veritabanında seed çalıştırmak istemiyorsanız `vercel-build` yerine `npm run build` kullanın.

## Proje yapısı / Structure

```
prisma/                  şema, migration'lar, seed (demo:reset)
src/lib/demo/seed.ts     tüm örnek veriyi üreten ve sıfırlayan fonksiyon
src/app/api/cron/reset   gece sıfırlama ucu (CRON_SECRET ile)
src/lib/analytics/       satış analizleri ve ürün aileleri eşlemesi
src/app/(app)/           panel, raporlar, müşteriler, bayiler, tedarikçiler, alışlar, analizler, yönetim
```

---

Demo amaçlıdır; hiçbir gerçek şirket, müşteri veya kişi verisi içermez.
For demo purposes only; contains no real company, customer or personal data.
