"use client";

import { useEffect, useMemo, useState } from "react";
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
  itineraryTransportMode,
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
      <div className="flex flex-wrap gap-2">
        {itinerary.map((day) => {
          const isActive = day.dayNumber === selectedDayNumber;

          return (
            <button
              key={day.dayNumber}
              type="button"
              onClick={() => setSelectedDayNumber(day.dayNumber)}
              className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                isActive
                  ? "bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-sm"
                  : "border border-rose-100 bg-white text-slate-700 hover:bg-rose-50"
              }`}
            >
              Ziua {day.dayNumber}
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-100">
        <ItineraryMapView
          day={selectedDay}
          itineraryTransportMode={itineraryTransportMode}
        />
      </div>
    </div>
  );
}