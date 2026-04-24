-- CreateTable
CREATE TABLE "BudgetPrediction" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "days" INTEGER NOT NULL,
    "mealsPerDay" INTEGER NOT NULL,
    "activitiesPerDay" INTEGER NOT NULL,
    "transportUsage" INTEGER NOT NULL,
    "extra" INTEGER NOT NULL,
    "budgetType" TEXT NOT NULL,
    "baseMealCost" DOUBLE PRECISION NOT NULL,
    "baseTransportCost" DOUBLE PRECISION NOT NULL,
    "baseActivityCost" DOUBLE PRECISION NOT NULL,
    "baseCoffeeCost" DOUBLE PRECISION NOT NULL,
    "predictedTotalCost" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BudgetPrediction_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "BudgetPrediction" ADD CONSTRAINT "BudgetPrediction_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
