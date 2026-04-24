"use client";

import SavedPlaceCard from "@/components/TripDetails/optimize/SavedPlaceCard";
import type { TripPlaceUI } from "@/components/TripDetails/OptimizeTripTab";

type SavedPlacesListProps = {
  places: TripPlaceUI[];
  onDeletePlace: (placeId: string) => void;
  loading?: boolean;
};

export default function SavedPlacesList({
  places,
  onDeletePlace,
  loading = false,
}: SavedPlacesListProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-28 animate-pulse rounded-3xl bg-slate-100" />
        <div className="h-28 animate-pulse rounded-3xl bg-slate-100" />
        <div className="h-28 animate-pulse rounded-3xl bg-slate-100" />
      </div>
    );
  }

  if (places.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500">
        Nu ai adăugat încă locuri pentru itinerariu.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {places.map((place, index) => (
        <SavedPlaceCard
          key={place.id}
          place={place}
          index={index}
          onDelete={onDeletePlace}
        />
      ))}
    </div>
  );
}