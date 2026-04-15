"use client";

import { Clock3, Flag, MapPin, Trash2, Pin } from "lucide-react";
import type { TripPlaceUI } from "@/components/TripDetails/OptimizeTripTab";

type SavedPlaceCardProps = {
  place: TripPlaceUI;
  onDelete: (placeId: string) => void;
};

function formatCategory(category: TripPlaceUI["category"]) {
  return category.charAt(0) + category.slice(1).toLowerCase();
}

export default function SavedPlaceCard({
  place,
  onDelete,
}: SavedPlaceCardProps) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h4 className="font-bold text-slate-900">{place.name}</h4>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              {formatCategory(place.category)}
            </span>

            {place.isPinned ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-rose-600">
                <Pin className="h-3 w-3" />
                pinned
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete(place.id)}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
          title="Șterge locul"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {place.address ? (
        <div className="mb-2 flex items-start gap-2 text-sm text-slate-500">
          <MapPin className="mt-0.5 h-4 w-4 text-orange-500" />
          <span>{place.address}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Clock3 className="h-3.5 w-3.5 text-sky-500" />
          {place.visitDurationMinutes} min
        </span>

        <span className="inline-flex items-center gap-1">
          <Flag className="h-3.5 w-3.5 text-orange-500" />
          prioritate {place.priority}/5
        </span>
      </div>

      {place.notes ? (
        <p className="mt-3 text-sm text-slate-600">{place.notes}</p>
      ) : null}
    </div>
  );
}