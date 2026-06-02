"use client";

import { Plus, QrCode, Calculator } from "lucide-react";
import { useRouter } from "next/navigation";

type DashboardActionsProps = {
  onOpenCreateTrip: () => void;
  onOpenJoinTrip: () => void;
};

export default function DashboardActions({
  onOpenCreateTrip,
  onOpenJoinTrip,
}: DashboardActionsProps) {
  const router = useRouter();

  return (
    <div className="flex w-full flex-col gap-3 lg:w-auto lg:min-w-[360px]">
      <button
        type="button"
        onClick={onOpenCreateTrip}
        className="flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-orange-400/90 to-orange-500/90 px-8 py-4 text-base font-bold text-white shadow-md shadow-orange-400/20 transition-all duration-300 hover:-translate-y-0.5 hover:from-orange-400 hover:to-orange-500 hover:shadow-orange-400/30"
      >
        <Plus size={20} />
        Creează trip nou
      </button>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onOpenJoinTrip}
          className="flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:text-rose-500"
        >
          <QrCode size={18} />
          Cod invitație
        </button>

        <button
          type="button"
          onClick={() => router.push("/budget-predict")}
          className="flex items-center justify-center gap-2 rounded-full border border-orange-100 bg-white px-6 py-3.5 text-sm font-bold text-orange-500 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50"
        >
          <Calculator size={18} />
          Estimează buget
        </button>
      </div>
    </div>
  );
}