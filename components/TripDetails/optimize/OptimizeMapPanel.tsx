"use client";

import { useEffect, useMemo, useState } from "react";
import MapDaySelector from "@/components/TripDetails/optimize/MapDaySelector";
import ItineraryMapView from "@/components/TripDetails/optimize/ItineraryMapView";
import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

type OptimizeMapPanelProps = {
  itinerary: DayItineraryUI[];
  itineraryTransportMode:
    | "WALKING"
    | "DRIVING"
    | "PUBLIC_TRANSPORT"
    | "MIXED"
    | null;
};

export default function OptimizeMapPanel({
  itinerary,
  itineraryTransportMode
}: OptimizeMapPanelProps) {
  const firstDayNumber = useMemo(() => {
    return itinerary.length > 0 ? itinerary[0].dayNumber : 1;
  }, [itinerary]);

  const [selectedDayNumber, setSelectedDayNumber] = useState(firstDayNumber);

  useEffect(() => {
    setSelectedDayNumber(firstDayNumber);
  }, [firstDayNumber]);

  const selectedDay =
    itinerary.find((day) => day.dayNumber === selectedDayNumber) || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">
            Hartă itinerariu
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Vizualizare cu markeri pentru stopurile zilei selectate.
          </p>
        </div>
      </div>

      <MapDaySelector
        days={itinerary}
        selectedDayNumber={selectedDayNumber}
        onSelectDay={setSelectedDayNumber}
      />

      <div className="overflow-hidden rounded-3xl border border-slate-100">
        <ItineraryMapView
        day={selectedDay}
        itineraryTransportMode={itineraryTransportMode}
      />
      </div>
    </div>
  );
}