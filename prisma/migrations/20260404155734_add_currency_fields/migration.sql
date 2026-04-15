-- AlterTable
ALTER TABLE "Receipt" ADD COLUMN     "currencyCode" TEXT,
ADD COLUMN     "currencyRaw" TEXT,
ADD COLUMN     "currencySymbol" TEXT;

-- AlterTable
ALTER TABLE "Settlement" ADD COLUMN     "currencyCode" TEXT,
ADD COLUMN     "currencySymbol" TEXT;

-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "defaultCurrencyCode" TEXT,
ADD COLUMN     "defaultCurrencySymbol" TEXT;

-- CreateIndex
CREATE INDEX "Receipt_currencyCode_idx" ON "Receipt"("currencyCode");

-- CreateIndex
CREATE INDEX "Settlement_currencyCode_idx" ON "Settlement"("currencyCode");
