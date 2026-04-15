"use client";

import { Clock3, MapPin, Route, Trash2 } from "lucide-react";
import type { TripItineraryStopUI } from "@/components/TripDetails/OptimizeTripTab";

type ItineraryStopCardProps = {
  stop: TripItineraryStopUI;
  onDelete: (stopId: string) => void;
};

function formatMinutes(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export default function ItineraryStopCard({
  stop,
  onDelete,
}: ItineraryStopCardProps) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">
              {stop.type}
            </span>

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Clock3 className="h-3.5 w-3.5 text-sky-500" />
              {formatMinutes(stop.startMinute)} - {formatMinutes(stop.endMinute)}
            </span>
          </div>

          <h4 className="truncate text-base font-bold text-slate-900">
            {stop.title}
          </h4>

          {stop.address ? (
            <div className="mt-2 flex items-start gap-2 text-sm text-slate-500">
              <MapPin className="mt-0.5 h-4 w-4 text-rose-500" />
              <span>{stop.address}</span>
            </div>
          ) : null}

          {typeof stop.travelMinutesFromPrevious === "number" ? (
            <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Route className="h-3.5 w-3.5 text-orange-500" />
              {stop.travelMinutesFromPrevious} min de la stopul anterior
            </div>
          ) : null}

          {stop.notes ? (
            <p className="mt-2 text-sm text-slate-600">{stop.notes}</p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onDelete(stop.id)}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
          title="Șterge stop"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}