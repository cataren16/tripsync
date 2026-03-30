"use client";

import { Plus, QrCode } from "lucide-react";

type DashboardActionsProps = {
  onOpenCreateTrip: () => void;
  onOpenJoinTrip: () => void;
};

export default function DashboardActions({
  onOpenCreateTrip,
  onOpenJoinTrip,
}: DashboardActionsProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <button
        type="button"
        onClick={onOpenCreateTrip}
        className="flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 px-8 py-4 font-bold text-white shadow-xl shadow-rose-500/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-rose-500/30"
      >
        <Plus size={20} />
        Creează Trip Nou
      </button>

      <button
        type="button"
        onClick={onOpenJoinTrip}
        className="flex items-center justify-center gap-3 rounded-2xl border-2 border-white/80 bg-white/70 px-8 py-4 font-bold text-slate-700 shadow-sm backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:text-orange-500"
      >
        <QrCode size={20} />
        Alătură-te cu Cod
      </button>
    </div>
  );
}