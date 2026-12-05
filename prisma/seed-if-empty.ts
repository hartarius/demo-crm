/**
 * Called during the Vercel build: loads the demo data if the database (User table) is empty.
 * Otherwise does nothing (existing data is preserved).
 */
import { PrismaClient } from "@prisma/client";
import { resetDemoData } from "../src/lib/demo/seed";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.count();
  if (users === 0) {
    const counts = await resetDemoData(prisma);
    console.log(`Demo data loaded: ${JSON.stringify(counts)}`);
  } else {
    console.log(`Database is not empty (${users} users); demo seed skipped.`);
  }
}

main().finally(() => prisma.$disconnect());
