"use client";

import { useMemo, useState } from "react";
import TripCard from "@/components/Dashboard/TripCard";
import { Plane } from "lucide-react";

export type DashboardTrip = {
  id: string;
  title: string;
  destinationName: string;
  destinationCountry?: string | null;
  startDate: string;
  endDate: string;
  inviteCode: string;
  role: "ADMIN" | "MEMBER";
  status: string;
  statusColor: "rose" | "teal" | "slate";
};

type TripsSectionProps = {
  trips: DashboardTrip[];
};

type FilterType = "ALL" | "FUTURE" | "PAST";

export default function TripsSection({ trips }: TripsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("ALL");

  const futureTrips = useMemo(
    () => trips.filter((trip) => trip.status === "VIITOR" || trip.status === "ÎN CURS"),
    [trips]
  );

  const pastTrips = useMemo(
    () => trips.filter((trip) => trip.status === "FINALIZAT"),
    [trips]
  );

  const filteredTrips = useMemo(() => {
    if (activeFilter === "FUTURE") {
      return futureTrips;
    }

    if (activeFilter === "PAST") {
      return pastTrips;
    }

    return trips;
  }, [activeFilter, futureTrips, pastTrips, trips]);

  function getFilterButtonClass(filter: FilterType) {
    const isActive = activeFilter === filter;

    return isActive
      ? "rounded-lg bg-white px-4 py-1.5 text-sm font-bold text-rose-500 shadow-sm"
      : "rounded-lg px-4 py-1.5 text-sm font-semibold text-slate-500 transition hover:bg-white/60 hover:text-slate-700";
  }

  return (
    <section className="relative z-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-3 text-2xl font-bold text-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-500">
            <Plane size={16} />
          </div>
          Călătoriile Mele
        </h2>

        <div className="flex gap-1 rounded-xl border border-white/60 bg-white/70 p-1 backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setActiveFilter("ALL")}
            className={getFilterButtonClass("ALL")}
          >
            Toate ({trips.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter("FUTURE")}
            className={getFilterButtonClass("FUTURE")}
          >
            Viitoare ({futureTrips.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter("PAST")}
            className={getFilterButtonClass("PAST")}
          >
            Trecute ({pastTrips.length})
          </button>
        </div>
      </div>

      {filteredTrips.length > 0 ? (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filteredTrips.map((trip) => (
            <TripCard
              id={trip.id}
              key={trip.id}
              title={trip.title}
              destinationName={trip.destinationName}
              destinationCountry={trip.destinationCountry}
              startDate={trip.startDate}
              endDate={trip.endDate}
              inviteCode={trip.inviteCode}
              role={trip.role}
              status={trip.status}
              statusColor={trip.statusColor}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white/70 px-6 py-10 text-center text-sm font-medium text-slate-500">
          Nu există călătorii pentru filtrul selectat.
        </div>
      )}
    </section>
  );
}