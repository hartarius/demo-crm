/**
 * Vercel build sırasında çağrılır: veritabanı (User tablosu) boşsa demo veriyi yükler.
 * Boş değilse hiçbir şey yapmaz (mevcut veri korunur).
 */
import { PrismaClient } from "@prisma/client";
import { resetDemoData } from "../src/lib/demo/seed";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.count();
  if (users === 0) {
    const counts = await resetDemoData(prisma);
    console.log(`Demo verileri yüklendi: ${JSON.stringify(counts)}`);
  } else {
    console.log(`Veritabanı boş değil (${users} kullanıcı); demo seed atlandı.`);
  }
}

main().finally(() => prisma.$disconnect());
