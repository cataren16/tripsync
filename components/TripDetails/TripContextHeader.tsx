"use client";

import { useState } from "react";
import { Copy, Check, MapPin, CalendarDays, Users } from "lucide-react";

type Trip = {
  id: string;
  title: string;
  destinationName: string;
  destinationCountry?: string | null;
  startDate: string;
  endDate: string;
  inviteCode: string;
};

type TripContextHeaderProps = {
  trip: Trip;
  membersCount: number;
};

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("ro-RO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function TripContextHeader({
  trip,
  membersCount,
}: TripContextHeaderProps) {
  const [copied, setCopied] = useState(false);

  const destinationLabel = trip.destinationCountry
    ? `${trip.destinationName}, ${trip.destinationCountry}`
    : trip.destinationName;

  async function handleCopyInviteCode() {
    try {
      await navigator.clipboard.writeText(trip.inviteCode);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch (error) {
      console.error("Copy invite code error:", error);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-gradient-to-r from-rose-500 to-orange-400 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Trip
            </span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            {trip.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-500 sm:text-base">
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-rose-500" />
              {destinationLabel}
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-orange-500" />
              {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row lg:flex-col lg:items-end">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">
              Cod invitație
            </div>

            <div className="flex items-center gap-3">
              <div className="font-mono text-lg font-bold tracking-widest text-slate-800">
                {trip.inviteCode}
              </div>

              <button
                type="button"
                onClick={handleCopyInviteCode}
                className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                title="Copiază codul"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            {copied && (
              <div className="mt-2 text-xs font-semibold text-emerald-600">
                Cod copiat
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Users className="h-4 w-4 text-sky-500" />
            Membri: {membersCount}
          </div>
        </div>
      </div>
    </section>
  );
}