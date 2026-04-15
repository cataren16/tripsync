"use client";

import { MapPinned, Sparkles } from "lucide-react";

type OptimizeEmptyStateProps = {
  hasPlaces: boolean;
};

export default function OptimizeEmptyState({
  hasPlaces,
}: OptimizeEmptyStateProps) {
  return (
    <div className="flex min-h-[440px] flex-col items-center justify-center text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-100 to-orange-100 text-rose-500">
        {hasPlaces ? (
          <Sparkles className="h-8 w-8" />
        ) : (
          <MapPinned className="h-8 w-8" />
        )}
      </div>

      <h3 className="text-2xl font-extrabold text-slate-900">
        {hasPlaces
          ? "Configurează și generează itinerariul"
          : "Adaugă mai întâi locuri în trip"}
      </h3>

      <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
        {hasPlaces
          ? "Ai deja locuri salvate. Folosește panoul din dreapta pentru a seta zilele, ritmul și preferințele, apoi generează primul tău itinerariu."
          : "Începe prin a adăuga manual obiective, restaurante, hoteluri sau alte puncte de interes în panoul din stânga."}
      </p>
    </div>
  );
}