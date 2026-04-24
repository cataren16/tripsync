"use client";

import { Clock3, Flag, MapPin, Trash2 } from "lucide-react";
import type { TripPlaceUI } from "@/components/TripDetails/OptimizeTripTab";

type SavedPlaceCardProps = {
  place: TripPlaceUI;
  index: number;
  onDelete: (placeId: string) => void;
};

function formatCategory(category: TripPlaceUI["category"]) {
  switch (category) {
    case "ATTRACTION":
      return "Atracție";
    case "RESTAURANT":
      return "Restaurant";
    case "CAFE":
      return "Cafenea";
    case "HOTEL":
      return "Cazare";
    case "VIEWPOINT":
      return "Belvedere";
    case "MUSEUM":
      return "Muzeu";
    case "PARK":
      return "Parc";
    case "SHOP":
      return "Magazin";
    case "OTHER":
    default:
      return "Alt tip";
  }
}

function formatPriority(priority: number) {
  if (priority >= 5) {
    return "Mare";
  }

  if (priority <= 1) {
    return "Mică";
  }

  return "Medie";
}

function getCardAccentClasses(index: number) {
  const variants = [
    "border-slate-200",
    "border-rose-100",
    "border-sky-100",
    "border-amber-100",
    "border-emerald-100",
  ];

  return variants[index % variants.length];
}

export default function SavedPlaceCard({
  place,
  index,
  onDelete,
}: SavedPlaceCardProps) {
  return (
    <div
      className={`rounded-3xl border bg-white p-4 shadow-sm transition hover:shadow-md ${getCardAccentClasses(
        index
      )}`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate text-lg font-extrabold text-slate-900">
            {place.name}
          </h4>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              {formatCategory(place.category)}
            </span>
            {place.isPinned ? (
              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-rose-600">
                📌 Must-see
              </span>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete(place.id)}
          className="shrink-0 rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
          title="Șterge locul"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {place.address ? (
        <div className="mb-3 flex items-start gap-2 text-sm leading-6 text-slate-500">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
          <span>{place.address}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1.5">
          <Clock3 className="h-3.5 w-3.5 text-sky-500" />
          {place.visitDurationMinutes} min
        </span>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1.5">
          <Flag className="h-3.5 w-3.5 text-orange-500" />
          prioritate {formatPriority(place.priority)}
        </span>
      </div>
    </div>
  );
}