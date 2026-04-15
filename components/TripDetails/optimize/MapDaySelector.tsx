"use client";

import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

type MapDaySelectorProps = {
  days: DayItineraryUI[];
  selectedDayNumber: number;
  onSelectDay: (dayNumber: number) => void;
};

const dayColors = [
  "bg-rose-500 text-white",
  "bg-sky-500 text-white",
  "bg-emerald-500 text-white",
  "bg-orange-500 text-white",
  "bg-violet-500 text-white",
  "bg-teal-500 text-white",
];

export default function MapDaySelector({
  days,
  selectedDayNumber,
  onSelectDay,
}: MapDaySelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {days.map((day, index) => {
        const isActive = day.dayNumber === selectedDayNumber;
        const activeColor = dayColors[index % dayColors.length];

        return (
          <button
            key={day.dayNumber}
            type="button"
            onClick={() => onSelectDay(day.dayNumber)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              isActive
                ? activeColor
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Ziua {day.dayNumber}
          </button>
        );
      })}
    </div>
  );
}