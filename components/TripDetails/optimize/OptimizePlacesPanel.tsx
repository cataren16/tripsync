"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import AddPlaceForm from "@/components/TripDetails/optimize/AddPlaceForm";
import SavedPlacesList from "@/components/TripDetails/optimize/SavedPlacesList";
import type { TripPlaceUI } from "@/components/TripDetails/OptimizeTripTab";

type OptimizePlacesPanelProps = {
  tripId: string;
  places: TripPlaceUI[];
  onPlaceAdded: () => void;
  onDeletePlace: (placeId: string) => void;
  loading?: boolean;
  error?: string;
};

export default function OptimizePlacesPanel({
  tripId,
  places,
  onPlaceAdded,
  onDeletePlace,
  loading = false,
  error = "",
}: OptimizePlacesPanelProps) {
  const [isSavedPlacesOpen, setIsSavedPlacesOpen] = useState(true);

  const placesCountLabel = useMemo(() => {
    return `${places.length}`;
  }, [places.length]);

  return (
    <aside className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm xl:sticky xl:top-6 xl:h-fit">
      <div className="mb-5">
        <h2 className="text-lg font-extrabold text-slate-900">
          Locuri pentru itinerariu
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Caută locuri reale și adaugă-le în planul trip-ului.
        </p>
      </div>

      <AddPlaceForm tripId={tripId} onPlaceAdded={onPlaceAdded} />

      <div className="my-5 h-px bg-slate-100" />

      <div className="rounded-2xl border border-slate-200 bg-slate-50">
        <button
          type="button"
          onClick={() => setIsSavedPlacesOpen((current) => !current)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-100/70"
        >
          <div className="flex items-center gap-3">
            <div>
              <div className="text-sm font-bold text-slate-800">
                Locuri salvate
              </div>
              <div className="text-xs text-slate-500">
                Vezi rapid locurile deja adăugate
              </div>
            </div>

            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-sm">
              {placesCountLabel}
            </span>
          </div>

          <div className="shrink-0 text-slate-500">
            {isSavedPlacesOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </div>
        </button>

        {isSavedPlacesOpen ? (
          <div className="border-t border-slate-200 px-3 py-3">
            {error ? (
              <div className="mb-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            ) : null}

            <div className="max-h-[420px] overflow-y-auto pr-1">
              <SavedPlacesList
                places={places}
                onDeletePlace={onDeletePlace}
                loading={loading}
              />
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}