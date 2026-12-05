import type { Prisma, PrismaClient } from "@prisma/client";

/** Alış belgelerinin para birimi bazında toplamları (para birimleri asla birbirine eklenmez) */
export async function purchaseTotals(db: PrismaClient, where: Prisma.PurchaseWhereInput) {
  const g = await db.purchase.groupBy({
    by: ["currency"], where, _count: { _all: true },
    _sum: { grossAmount: true, discount: true, netAmount: true, vatAmount: true, totalAmount: true },
    orderBy: { currency: "asc" },
  });
  return g.map((x) => ({
    currency: x.currency, count: x._count._all,
    gross: Number(x._sum.grossAmount ?? 0), discount: Number(x._sum.discount ?? 0), net: Number(x._sum.netAmount ?? 0),
    vat: Number(x._sum.vatAmount ?? 0), total: Number(x._sum.totalAmount ?? 0),
  }));
}
