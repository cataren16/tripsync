"use client";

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
  return (
    <aside className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm xl:sticky xl:top-6 xl:h-fit">
      <div className="mb-5">
        <h2 className="text-lg font-extrabold text-slate-900">
          Locuri pentru itinerariu
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Adaugă manual locurile pe care vrei să le incluzi în plan.
        </p>
      </div>

      <AddPlaceForm tripId={tripId} onPlaceAdded={onPlaceAdded} />

      <div className="my-5 h-px bg-slate-100" />

      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800">Locuri salvate</h3>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
          {places.length}
        </span>
      </div>

      {error ? (
        <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      ) : null}

      <SavedPlacesList
        places={places}
        onDeletePlace={onDeletePlace}
        loading={loading}
      />
    </aside>
  );
}