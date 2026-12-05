/**
 * Resets the demo data: clears all tables and regenerates the fictional sample data.
 * Run: npm run demo:reset  (or npm run seed)
 * If ADMIN_PASSWORD is set, a real admin@example.com account is also created.
 */
import { PrismaClient } from "@prisma/client";
import { resetDemoData } from "../src/lib/demo/seed";

const prisma = new PrismaClient();

async function main() {
  const counts = await resetDemoData(prisma);
  console.log("Demo data loaded:");
  console.log(
    Object.entries(counts)
      .map(([k, v]) => `  ${k}: ${v}`)
      .join("\n"),
  );
  console.log("Demo account: demo@example.com / demo1234");
}

main().finally(() => prisma.$disconnect());
