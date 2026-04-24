"use client";

import { useState } from "react";
import OptimizeEmptyState from "@/components/TripDetails/optimize/OptimizeEmptyState";
import OptimizeGeneratingState from "@/components/TripDetails/optimize/OptimizeGeneratingState";
import ItineraryDaysView from "@/components/TripDetails/optimize/ItineraryDaysView";
import OptimizeMapPanel from "@/components/TripDetails/optimize/OptimizeMapPanel";
import type {
  DayItineraryUI,
  ExcludedPlaceUI,
} from "@/components/TripDetails/OptimizeTripTab";
import { Clock3, Flag, AlertCircle } from "lucide-react";

type OptimizeMainPanelProps = {
  hasPlaces: boolean;
  isGenerating: boolean;
  itinerary: DayItineraryUI[] | null;
  itineraryTransportMode:
    | "WALKING"
    | "DRIVING"
    | "PUBLIC_TRANSPORT"
    | "MIXED"
    | null;
  onDeleteStop: (stopId: string) => void;
  excludedPlaces: ExcludedPlaceUI[];
};

function formatPriority(priority: number) {
  if (priority >= 5) return "Mare";
  if (priority <= 1) return "Mică";
  return "Medie";
}

function ExcludedPlacesSection({
  excludedPlaces,
}: {
  excludedPlaces: ExcludedPlaceUI[];
}) {
  if (excludedPlaces.length === 0) return null;

  return (
    <div className="mt-6 rounded-2xl border border-amber-100 bg-amber-50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <AlertCircle className="h-4 w-4 text-amber-500" />
        <span className="text-sm font-bold text-amber-800">
          Locuri neîncadrate în plan ({excludedPlaces.length})
        </span>
      </div>
      <p className="mb-3 text-xs leading-5 text-amber-700">
        Aceste locuri nu au încăput în intervalul orar configurat. Poți mări
        numărul de zile, intervalul orar sau reduce duratele de vizitare.
      </p>
      <div className="space-y-2">
        {excludedPlaces.map((place) => (
          <div
            key={place.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-white px-3 py-2.5"
          >
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-800">
                {place.isPinned ? "📌 " : ""}
                {place.name}
              </div>
              {place.address ? (
                <div className="mt-0.5 truncate text-xs text-slate-500">
                  {place.address}
                </div>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-1">
                <Clock3 className="h-3 w-3 text-sky-500" />
                {place.visitDurationMinutes} min
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-1">
                <Flag className="h-3 w-3 text-orange-500" />
                {formatPriority(place.priority)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OptimizeMainPanel({
  hasPlaces,
  isGenerating,
  itinerary,
  itineraryTransportMode,
  onDeleteStop,
  excludedPlaces,
}: OptimizeMainPanelProps) {
  const [activeView, setActiveView] = useState<"PLAN" | "MAP">("PLAN");

  if (isGenerating) {
    return (
      <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="min-h-[520px]">
          <OptimizeGeneratingState />
        </div>
      </section>
    );
  }

  if (!itinerary || itinerary.length === 0) {
    return (
      <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="min-h-[520px]">
          <OptimizeEmptyState hasPlaces={hasPlaces} />
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Itinerariul generat
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Poți vedea planul pe zile sau traseul pe hartă.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 rounded-2xl border border-rose-100 bg-rose-50/60 p-1.5 sm:max-w-[280px]">
          <button
            type="button"
            onClick={() => setActiveView("PLAN")}
            className={`rounded-2xl px-4 py-3 text-sm font-bold transition ${
              activeView === "PLAN"
                ? "bg-white text-rose-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Plan
          </button>

          <button
            type="button"
            onClick={() => setActiveView("MAP")}
            className={`rounded-2xl px-4 py-3 text-sm font-bold transition ${
              activeView === "MAP"
                ? "bg-white text-rose-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Hartă
          </button>
        </div>
      </div>

      {activeView === "MAP" ? (
        <OptimizeMapPanel
          itinerary={itinerary}
          itineraryTransportMode={itineraryTransportMode}
        />
      ) : (
        <ItineraryDaysView days={itinerary} onDeleteStop={onDeleteStop} />
      )}

      <ExcludedPlacesSection excludedPlaces={excludedPlaces} />
    </section>
  );
}