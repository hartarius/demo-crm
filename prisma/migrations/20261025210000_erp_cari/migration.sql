-- CreateEnum
CREATE TYPE "ErpKind" AS ENUM ('MUSTERI', 'TEDARIKCI');

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "erpAddress" TEXT,
ADD COLUMN     "erpCheque" DECIMAL(16,2),
ADD COLUMN     "erpClass1" TEXT,
ADD COLUMN     "erpClass2" TEXT,
ADD COLUMN     "erpCode" TEXT,
ADD COLUMN     "erpContact" TEXT,
ADD COLUMN     "erpCredit" DECIMAL(16,2),
ADD COLUMN     "erpCurrency" TEXT,
ADD COLUMN     "erpDebit" DECIMAL(16,2),
ADD COLUMN     "erpDueDays" INTEGER,
ADD COLUMN     "erpEmail" TEXT,
ADD COLUMN     "erpFixedDiscount" DECIMAL(8,2),
ADD COLUMN     "erpKey" TEXT,
ADD COLUMN     "erpLastCollection" TIMESTAMP(3),
ADD COLUMN     "erpMissingSince" TIMESTAMP(3),
ADD COLUMN     "erpName" TEXT,
ADD COLUMN     "erpNotes" TEXT,
ADD COLUMN     "erpOtherContact" TEXT,
ADD COLUMN     "erpOverdueBalance" DECIMAL(16,2),
ADD COLUMN     "erpOverdueDays" INTEGER,
ADD COLUMN     "erpPhone" TEXT,
ADD COLUMN     "erpPhone2" TEXT,
ADD COLUMN     "erpPriceList" TEXT,
ADD COLUMN     "erpRaw" JSONB,
ADD COLUMN     "erpRegisteredAt" TIMESTAMP(3),
ADD COLUMN     "erpSource" TEXT,
ADD COLUMN     "erpSyncedAt" TIMESTAMP(3),
ADD COLUMN     "erpTaxNo" TEXT,
ADD COLUMN     "erpTaxOffice" TEXT,
ADD COLUMN     "erpTurnover" DECIMAL(16,2);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,
    "erpKey" TEXT,
    "erpCode" TEXT,
    "erpSource" TEXT,
    "erpName" TEXT,
    "erpPhone" TEXT,
    "erpPhone2" TEXT,
    "erpEmail" TEXT,
    "erpClass1" TEXT,
    "erpClass2" TEXT,
    "erpCurrency" TEXT,
    "erpDebit" DECIMAL(16,2),
    "erpCredit" DECIMAL(16,2),
    "erpCheque" DECIMAL(16,2),
    "erpFixedDiscount" DECIMAL(8,2),
    "erpLastCollection" TIMESTAMP(3),
    "erpAddress" TEXT,
    "erpOtherContact" TEXT,
    "erpTaxOffice" TEXT,
    "erpTaxNo" TEXT,
    "erpTurnover" DECIMAL(16,2),
    "erpRegisteredAt" TIMESTAMP(3),
    "erpNotes" TEXT,
    "erpDueDays" INTEGER,
    "erpOverdueDays" INTEGER,
    "erpOverdueBalance" DECIMAL(16,2),
    "erpContact" TEXT,
    "erpPriceList" TEXT,
    "erpRaw" JSONB,
    "erpSyncedAt" TIMESTAMP(3),
    "erpMissingSince" TIMESTAMP(3),

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ErpImport" (
    "id" TEXT NOT NULL,
    "kind" "ErpKind" NOT NULL,
    "fileName" TEXT NOT NULL,
    "reportDate" TIMESTAMP(3),
    "rows" INTEGER NOT NULL,
    "created" INTEGER NOT NULL,
    "updated" INTEGER NOT NULL,
    "unchanged" INTEGER NOT NULL,
    "linked" INTEGER NOT NULL,
    "missing" INTEGER NOT NULL,
    "skipped" INTEGER NOT NULL,
    "issues" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,

    CONSTRAINT "ErpImport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_erpKey_key" ON "Supplier"("erpKey");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_erpCode_key" ON "Supplier"("erpCode");

-- CreateIndex
CREATE INDEX "Supplier_name_idx" ON "Supplier"("name");

-- CreateIndex
CREATE INDEX "Supplier_erpClass1_idx" ON "Supplier"("erpClass1");

-- CreateIndex
CREATE INDEX "Supplier_erpTaxNo_idx" ON "Supplier"("erpTaxNo");

-- CreateIndex
CREATE INDEX "ErpImport_kind_createdAt_idx" ON "ErpImport"("kind", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_erpKey_key" ON "Customer"("erpKey");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_erpCode_key" ON "Customer"("erpCode");

-- CreateIndex
CREATE INDEX "Customer_erpClass1_idx" ON "Customer"("erpClass1");

-- CreateIndex
CREATE INDEX "Customer_erpTaxNo_idx" ON "Customer"("erpTaxNo");

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ErpImport" ADD CONSTRAINT "ErpImport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

