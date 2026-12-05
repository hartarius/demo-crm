-- AlterEnum
ALTER TYPE "ErpKind" ADD VALUE 'ALIS';

-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL,
    "erpKey" TEXT NOT NULL,
    "supplierId" TEXT,
    "supplierMatch" TEXT,
    "supplierName" TEXT NOT NULL,
    "supplierTaxNo" TEXT,
    "supplierCode" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3),
    "documentNo" TEXT,
    "status" TEXT,
    "isReturn" BOOLEAN NOT NULL DEFAULT false,
    "createdByErp" TEXT,
    "warehouse" TEXT,
    "expenseType" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'TL',
    "exchangeRate" DECIMAL(16,6),
    "grossAmount" DECIMAL(18,4),
    "discount" DECIMAL(18,4),
    "netAmount" DECIMAL(18,4),
    "vatAmount" DECIMAL(18,4),
    "totalAmount" DECIMAL(18,4),
    "erpNotes" TEXT,
    "notes" TEXT,
    "erpRaw" JSONB,
    "erpSyncedAt" TIMESTAMP(3),
    "erpMissingSince" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseItem" (
    "id" TEXT NOT NULL,
    "purchaseId" TEXT NOT NULL,
    "line" INTEGER NOT NULL,
    "productName" TEXT NOT NULL,
    "description" TEXT,
    "productCode" TEXT,
    "brand" TEXT,
    "category" TEXT,
    "warehouse" TEXT,
    "quantity" DECIMAL(16,4),
    "unit" TEXT,
    "unitPrice" DECIMAL(16,4),
    "grossAmount" DECIMAL(18,4),
    "discount" DECIMAL(18,4),
    "netAmount" DECIMAL(18,4),
    "vatRate" DECIMAL(6,2),
    "vatAmount" DECIMAL(18,4),
    "total" DECIMAL(18,4),
    "erpRaw" JSONB,

    CONSTRAINT "PurchaseItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_erpKey_key" ON "Purchase"("erpKey");

-- CreateIndex
CREATE INDEX "Purchase_date_idx" ON "Purchase"("date");

-- CreateIndex
CREATE INDEX "Purchase_supplierId_date_idx" ON "Purchase"("supplierId", "date");

-- CreateIndex
CREATE INDEX "Purchase_currency_idx" ON "Purchase"("currency");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseItem_purchaseId_line_key" ON "PurchaseItem"("purchaseId", "line");

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseItem" ADD CONSTRAINT "PurchaseItem_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

