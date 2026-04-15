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

export default function TripsSection({ trips }: TripsSectionProps) {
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
            className="rounded-lg bg-white px-4 py-1.5 text-sm font-bold text-rose-500 shadow-sm"
          >
            Toate ({trips.length})
          </button>
          <button
            type="button"
            className="rounded-lg px-4 py-1.5 text-sm font-semibold text-slate-500 transition hover:bg-white/60"
          >
            Viitoare
          </button>
          <button
            type="button"
            className="rounded-lg px-4 py-1.5 text-sm font-semibold text-slate-500 transition hover:bg-white/60"
          >
            Trecute
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {trips.map((trip) => (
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
    </section>
  );
}