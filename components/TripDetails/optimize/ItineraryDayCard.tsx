"use client";

import ItineraryStopCard from "@/components/TripDetails/optimize/ItineraryStopCard";
import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

type ItineraryDayCardProps = {
  day: DayItineraryUI;
  onDeleteStop: (stopId: string) => void;
};

export default function ItineraryDayCard({
  day,
  onDeleteStop,
}: ItineraryDayCardProps) {
  return (
    <div className="rounded-3xl border border-slate-100 bg-slate-50/50 p-5">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">
            Ziua {day.dayNumber}
          </h3>
          <p className="text-sm text-slate-500">
            {day.totalStops} stopuri · {day.totalHours.toFixed(1)} ore
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {day.stops.map((stop) => (
          <ItineraryStopCard
            key={stop.id}
            stop={stop}
            onDelete={onDeleteStop}
          />
        ))}
      </div>
    </div>
  );
}