"use client";

import { useState } from "react";
import {
  CalendarDays,
  MapPin,
  ArrowRight,
  Copy,
  Check,
  Plane,
} from "lucide-react";
import Link from "next/link";

export type TripRole = "ADMIN" | "MEMBER";

type TripCardProps = {
  id: string;
  title: string;
  destinationName: string;
  destinationCountry?: string | null;
  startDate: string;
  endDate: string;
  inviteCode: string;
  role: TripRole;
  status: string;
  statusColor?: "rose" | "teal" | "slate";
};

export default function TripCard({
  id,
  title,
  destinationName,
  destinationCountry,
  startDate,
  endDate,
  inviteCode,
  role,
  status,
  statusColor = "rose",
}: TripCardProps) {
  const [copied, setCopied] = useState(false);
  const isAdmin = role === "ADMIN";

  const destinationLabel = destinationCountry
    ? `${destinationName}, ${destinationCountry}`
    : destinationName;

  const cardStyles = {
    rose: {
      status: "bg-rose-100 text-rose-500",
      header: "bg-gradient-to-br from-rose-400 to-orange-400",
      hover: "group-hover:text-rose-500",
      button: "hover:bg-rose-500 hover:shadow-rose-500/20",
      roleBadge: "bg-gradient-to-r from-rose-500 to-orange-400 text-white",
      icon: "text-orange-500",
      plane: "bg-rose-500 text-white",
    },
    teal: {
      status: "bg-teal-100 text-teal-700",
      header: "bg-gradient-to-br from-teal-400 to-emerald-500",
      hover: "group-hover:text-teal-600",
      button: "hover:border-teal-500 hover:text-teal-600",
      roleBadge: "bg-white/90 text-slate-700 border border-slate-200",
      icon: "text-teal-500",
      plane: "bg-teal-500 text-white",
    },
    slate: {
      status: "bg-slate-200 text-slate-600",
      header: "bg-gradient-to-br from-indigo-400 to-purple-500",
      hover: "group-hover:text-indigo-600",
      button: "hover:border-indigo-400 hover:text-indigo-600",
      roleBadge: "bg-slate-800 text-white",
      icon: "text-indigo-400",
      plane: "bg-indigo-500 text-white",
    },
  };

  const styles = cardStyles[statusColor];

  async function handleCopyInviteCode() {
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/75 shadow-[0_8px_28px_rgba(15,23,42,0.05)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div
        className={`absolute right-4 top-4 z-20 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold shadow-md ${styles.roleBadge}`}
      >
        {role}
      </div>

      <div className="relative h-20 overflow-hidden">
        <div
          className={`absolute inset-0 ${styles.header} transition-transform duration-500 group-hover:scale-105`}
        />
      </div>

      <div className="-mt-3 flex flex-grow flex-col rounded-t-[1.75rem] bg-white p-5">
        <div className="mb-2 flex justify-between">
          <span
            className={`rounded-lg px-3 py-1 text-[11px] font-extrabold ${styles.status}`}
          >
            {status}
          </span>
        </div>

        <h3
          className={`mb-1 line-clamp-1 text-xl font-extrabold text-slate-900 transition-colors ${styles.hover}`}
        >
          {title}
        </h3>

        <div className="mb-4 flex items-center text-sm font-medium text-slate-500">
          <MapPin size={15} className={`mr-2 ${styles.icon}`} />
          <span className="line-clamp-1">{destinationLabel}</span>
        </div>

        <div className="mb-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
          <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-700">
            <span>{startDate}</span>

            <div className="relative mx-3 flex flex-1 items-center">
              <div className="w-full border-t-2 border-dashed border-slate-200" />
              <div
                className={`absolute left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full shadow-sm ${styles.plane}`}
              >
                <Plane size={15} />
              </div>
            </div>

            <span>{endDate}</span>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
            <CalendarDays size={13} />
            {isAdmin ? "Administrezi acest trip" : "Participi la acest trip"}
          </div>
        </div>

        <div className="mt-auto">
          <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 p-2.5">
            <div className="text-[11px] font-bold uppercase text-slate-500">
              Cod invitație
            </div>

            <button
              type="button"
              onClick={handleCopyInviteCode}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs font-bold text-slate-800 shadow-sm transition hover:border-rose-300 hover:bg-rose-50"
            >
              {inviteCode}
              {copied ? (
                <Check size={13} className="text-green-500" />
              ) : (
                <Copy size={13} className="text-slate-400" />
              )}
            </button>
          </div>

          <Link
            href={`/trips/${id}`}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 border-transparent bg-slate-900 py-3 text-sm font-bold text-white transition-all ${styles.button}`}
          >
            Vezi detalii
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
}