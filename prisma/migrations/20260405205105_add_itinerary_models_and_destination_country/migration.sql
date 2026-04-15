-- CreateEnum
CREATE TYPE "PlaceSourceProvider" AS ENUM ('MAPBOX', 'GOOGLE', 'MANUAL');

-- CreateEnum
CREATE TYPE "TripPlaceCategory" AS ENUM ('ATTRACTION', 'RESTAURANT', 'CAFE', 'HOTEL', 'VIEWPOINT', 'MUSEUM', 'PARK', 'SHOP', 'OTHER');

-- CreateEnum
CREATE TYPE "ItineraryPace" AS ENUM ('RELAXED', 'BALANCED', 'INTENSIVE');

-- CreateEnum
CREATE TYPE "ItineraryTransportMode" AS ENUM ('WALKING', 'DRIVING', 'PUBLIC_TRANSPORT', 'MIXED');

-- CreateEnum
CREATE TYPE "ItineraryStopType" AS ENUM ('PLACE', 'MEAL', 'HOTEL', 'BREAK');

-- AlterTable
ALTER TABLE "Trip" ADD COLUMN     "destinationCountry" TEXT;

-- CreateTable
CREATE TABLE "TripPlace" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,
    "externalPlaceId" TEXT,
    "sourceProvider" "PlaceSourceProvider" NOT NULL DEFAULT 'MANUAL',
    "category" "TripPlaceCategory" NOT NULL DEFAULT 'OTHER',
    "visitDurationMinutes" INTEGER NOT NULL DEFAULT 60,
    "priority" INTEGER NOT NULL DEFAULT 3,
    "notes" TEXT,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TripPlace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripItinerary" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "daysCount" INTEGER NOT NULL,
    "startTimeMinutes" INTEGER NOT NULL,
    "endTimeMinutes" INTEGER NOT NULL,
    "transportMode" "ItineraryTransportMode" NOT NULL,
    "pace" "ItineraryPace" NOT NULL,
    "constraintsJson" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TripItinerary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripItineraryStop" (
    "id" TEXT NOT NULL,
    "itineraryId" TEXT NOT NULL,
    "tripPlaceId" TEXT,
    "dayNumber" INTEGER NOT NULL,
    "stopOrder" INTEGER NOT NULL,
    "type" "ItineraryStopType" NOT NULL,
    "title" TEXT NOT NULL,
    "address" TEXT,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "travelMinutesFromPrevious" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TripItineraryStop_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TripPlace_tripId_idx" ON "TripPlace"("tripId");

-- CreateIndex
CREATE INDEX "TripPlace_createdByUserId_idx" ON "TripPlace"("createdByUserId");

-- CreateIndex
CREATE INDEX "TripPlace_category_idx" ON "TripPlace"("category");

-- CreateIndex
CREATE INDEX "TripItinerary_tripId_idx" ON "TripItinerary"("tripId");

-- CreateIndex
CREATE INDEX "TripItinerary_createdByUserId_idx" ON "TripItinerary"("createdByUserId");

-- CreateIndex
CREATE INDEX "TripItinerary_isActive_idx" ON "TripItinerary"("isActive");

-- CreateIndex
CREATE INDEX "TripItineraryStop_itineraryId_idx" ON "TripItineraryStop"("itineraryId");

-- CreateIndex
CREATE INDEX "TripItineraryStop_tripPlaceId_idx" ON "TripItineraryStop"("tripPlaceId");

-- CreateIndex
CREATE INDEX "TripItineraryStop_dayNumber_idx" ON "TripItineraryStop"("dayNumber");

-- CreateIndex
CREATE INDEX "TripItineraryStop_itineraryId_dayNumber_stopOrder_idx" ON "TripItineraryStop"("itineraryId", "dayNumber", "stopOrder");

-- AddForeignKey
ALTER TABLE "TripPlace" ADD CONSTRAINT "TripPlace_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripPlace" ADD CONSTRAINT "TripPlace_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripItinerary" ADD CONSTRAINT "TripItinerary_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripItinerary" ADD CONSTRAINT "TripItinerary_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripItineraryStop" ADD CONSTRAINT "TripItineraryStop_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "TripItinerary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripItineraryStop" ADD CONSTRAINT "TripItineraryStop_tripPlaceId_fkey" FOREIGN KEY ("tripPlaceId") REFERENCES "TripPlace"("id") ON DELETE SET NULL ON UPDATE CASCADE;
