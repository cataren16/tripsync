"use client";

import { useState } from "react";
import OptimizeEmptyState from "@/components/TripDetails/optimize/OptimizeEmptyState";
import OptimizeGeneratingState from "@/components/TripDetails/optimize/OptimizeGeneratingState";
import ItineraryDaysView from "@/components/TripDetails/optimize/ItineraryDaysView";
import OptimizeMapPanel from "@/components/TripDetails/optimize/OptimizeMapPanel";
import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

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
};

export default function OptimizeMainPanel({
  hasPlaces,
  isGenerating,
  itinerary,
  itineraryTransportMode,
  onDeleteStop,
}: OptimizeMainPanelProps) {
  const [isMapOpen, setIsMapOpen] = useState(false);

  if (isGenerating) {
    return (
      <section className="min-h-[520px] rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
        <OptimizeGeneratingState />
      </section>
    );
  }

  if (!itinerary || itinerary.length === 0) {
    return (
      <section className="min-h-[520px] rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
        <OptimizeEmptyState hasPlaces={hasPlaces} />
      </section>
    );
  }

  return (
    <section className="min-h-[520px] rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">
            Itinerariul generat
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Poți vedea traseul în format listă sau pe hartă.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsMapOpen((current) => !current)}
          className={`rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
            isMapOpen
              ? "bg-slate-900 text-white hover:bg-slate-800"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {isMapOpen ? "Plan" : "Maps"}
        </button>
      </div>

      {isMapOpen ? (
        <OptimizeMapPanel
        itinerary={itinerary}
        itineraryTransportMode={itineraryTransportMode}
/>
      ) : (
        <ItineraryDaysView days={itinerary} onDeleteStop={onDeleteStop} />
      )}
    </section>
  );
}