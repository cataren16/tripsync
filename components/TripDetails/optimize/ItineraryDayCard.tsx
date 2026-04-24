"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import ItineraryStopCard from "@/components/TripDetails/optimize/ItineraryStopCard";
import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

type ItineraryDayCardProps = {
  day: DayItineraryUI;
  index: number;
  isOpen: boolean;
  onToggle: () => void;
  onDeleteStop: (stopId: string) => void;
};

function getDayAccentClasses(index: number, isOpen: boolean) {
  const variants = [
    {
      wrapper: isOpen
        ? "border-rose-200 bg-rose-50/60"
        : "border-rose-100 bg-white",
      badge: "bg-rose-100 text-rose-700",
      icon: isOpen ? "bg-white text-rose-600" : "bg-white text-slate-500",
      content: "bg-white/80",
    },
    {
      wrapper: isOpen
        ? "border-sky-200 bg-sky-50/60"
        : "border-sky-100 bg-white",
      badge: "bg-sky-100 text-sky-700",
      icon: isOpen ? "bg-white text-sky-600" : "bg-white text-slate-500",
      content: "bg-white/80",
    },
    {
      wrapper: isOpen
        ? "border-amber-200 bg-amber-50/60"
        : "border-amber-100 bg-white",
      badge: "bg-amber-100 text-amber-700",
      icon: isOpen ? "bg-white text-amber-600" : "bg-white text-slate-500",
      content: "bg-white/80",
    },
    {
      wrapper: isOpen
        ? "border-emerald-200 bg-emerald-50/60"
        : "border-emerald-100 bg-white",
      badge: "bg-emerald-100 text-emerald-700",
      icon: isOpen ? "bg-white text-emerald-600" : "bg-white text-slate-500",
      content: "bg-white/80",
    },
  ];

  return variants[index % variants.length];
}

export default function ItineraryDayCard({
  day,
  index,
  isOpen,
  onToggle,
  onDeleteStop,
}: ItineraryDayCardProps) {
  const accent = getDayAccentClasses(index, isOpen);

  return (
    <div
      className={`overflow-hidden rounded-3xl border shadow-sm transition ${accent.wrapper}`}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-white/40"
      >
        <div className="min-w-0">
          <div
            className={`mb-2 inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${accent.badge}`}
          >
            Ziua {day.dayNumber}
          </div>

          <p className="text-sm text-slate-600">
            {day.totalStops} obiective · {day.totalHours.toFixed(1)} ore
          </p>
        </div>

        <div
          className={`shrink-0 rounded-2xl border border-slate-200 p-2 shadow-sm ${accent.icon}`}
        >
          {isOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </div>
      </button>

      {isOpen ? (
        <div className={`border-t border-white/70 px-5 py-4 ${accent.content}`}>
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
      ) : null}
    </div>
  );
}