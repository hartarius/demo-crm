/**
 * Demo verisini sıfırlar: tüm tabloları temizler ve kurgusal örnek veriyi yeniden üretir.
 * Çalıştırma: npm run demo:reset  (veya npm run seed)
 * ADMIN_PASSWORD tanımlıysa ek olarak gerçek bir admin@example.com hesabı açılır.
 */
import { PrismaClient } from "@prisma/client";
import { resetDemoData } from "../src/lib/demo/seed";

const prisma = new PrismaClient();

async function main() {
  const counts = await resetDemoData(prisma);
  console.log("Demo verileri yüklendi:");
  console.log(
    Object.entries(counts)
      .map(([k, v]) => `  ${k}: ${v}`)
      .join("\n"),
  );
  console.log("Demo hesabı: demo@example.com / demo1234");
}

main().finally(() => prisma.$disconnect());
