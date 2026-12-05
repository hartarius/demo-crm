-- CreateTable
CREATE TABLE "Dealer" (
    "id" TEXT NOT NULL,
    "importKey" TEXT,
    "name" TEXT NOT NULL,
    "title" TEXT,
    "city" TEXT,
    "district" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "contact" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "geoSource" TEXT,
    "geoAccuracy" TEXT,
    "mapsUrl" TEXT,
    "customerId" TEXT,
    "customerMatch" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dealer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Dealer_importKey_key" ON "Dealer"("importKey");

-- CreateIndex
CREATE INDEX "Dealer_city_idx" ON "Dealer"("city");

-- CreateIndex
CREATE INDEX "Dealer_customerId_idx" ON "Dealer"("customerId");

-- AddForeignKey
ALTER TABLE "Dealer" ADD CONSTRAINT "Dealer_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
