"use client";

import ItineraryDayCard from "@/components/TripDetails/optimize/ItineraryDayCard";
import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

type ItineraryDaysViewProps = {
  days: DayItineraryUI[];
  onDeleteStop: (stopId: string) => void;
};

export default function ItineraryDaysView({
  days,
  onDeleteStop,
}: ItineraryDaysViewProps) {
  return (
    <div className="space-y-5">
      <div className="mb-2">
        <h2 className="text-xl font-extrabold text-slate-900">
          Itinerariul generat
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Mai jos vei vedea planul împărțit pe zile.
        </p>
      </div>

      {days.map((day) => (
        <ItineraryDayCard
          key={day.dayNumber}
          day={day}
          onDeleteStop={onDeleteStop}
        />
      ))}
    </div>
  );
}