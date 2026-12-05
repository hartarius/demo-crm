-- AlterEnum
ALTER TYPE "ErpKind" ADD VALUE 'SATIS';

-- CreateTable
CREATE TABLE "Sale" (
    "id" TEXT NOT NULL,
    "erpKey" TEXT NOT NULL,
    "customerId" TEXT,
    "customerMatch" TEXT,
    "customerName" TEXT NOT NULL,
    "taxNo" TEXT,
    "customerCode" TEXT,
    "customerEmail" TEXT,
    "customerPhone" TEXT,
    "address" TEXT,
    "shipAddress" TEXT,
    "city" TEXT,
    "class1" TEXT,
    "class2" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3),
    "shipDate" TIMESTAMP(3),
    "orderNo" TEXT,
    "orderDate" TIMESTAMP(3),
    "documentNo" TEXT,
    "status" TEXT,
    "source" TEXT,
    "cargo" TEXT,
    "isReturn" BOOLEAN NOT NULL DEFAULT false,
    "createdByErp" TEXT,
    "warehouse" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'TL',
    "exchangeRate" DECIMAL(16,6),
    "costAmount" DECIMAL(18,4),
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

    CONSTRAINT "Sale_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SaleItem" (
    "id" TEXT NOT NULL,
    "saleId" TEXT NOT NULL,
    "line" INTEGER NOT NULL,
    "productName" TEXT NOT NULL,
    "description" TEXT,
    "productCode" TEXT,
    "brand" TEXT,
    "category" TEXT,
    "gtip" TEXT,
    "warehouse" TEXT,
    "quantity" DECIMAL(16,4),
    "unit" TEXT,
    "unitPrice" DECIMAL(16,4),
    "costPrice" DECIMAL(16,4),
    "grossAmount" DECIMAL(18,4),
    "discountRate" DECIMAL(8,4),
    "discount" DECIMAL(18,4),
    "netAmount" DECIMAL(18,4),
    "vatRate" DECIMAL(6,2),
    "vatAmount" DECIMAL(18,4),
    "total" DECIMAL(18,4),
    "erpRaw" JSONB,

    CONSTRAINT "SaleItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sale_erpKey_key" ON "Sale"("erpKey");

-- CreateIndex
CREATE INDEX "Sale_date_idx" ON "Sale"("date");

-- CreateIndex
CREATE INDEX "Sale_customerId_date_idx" ON "Sale"("customerId", "date");

-- CreateIndex
CREATE INDEX "Sale_currency_date_idx" ON "Sale"("currency", "date");

-- CreateIndex
CREATE INDEX "Sale_city_idx" ON "Sale"("city");

-- CreateIndex
CREATE INDEX "SaleItem_productName_idx" ON "SaleItem"("productName");

-- CreateIndex
CREATE UNIQUE INDEX "SaleItem_saleId_line_key" ON "SaleItem"("saleId", "line");

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE CASCADE ON UPDATE CASCADE;

