"use client";

import { Receipt, Map } from "lucide-react";

type TripTabsProps = {
  activeTab: "split" | "optimize";
  onChangeTab: (tab: "split" | "optimize") => void;
};

export default function TripTabs({
  activeTab,
  onChangeTab,
}: TripTabsProps) {
  return (
    <div className="flex gap-2 border-b border-slate-200">
      <button
        onClick={() => onChangeTab("split")}
        className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors sm:text-base ${
          activeTab === "split"
            ? "border-orange-400 text-orange-500"
            : "border-transparent text-slate-500 hover:text-slate-800"
        }`}
      >
        <Receipt className="h-5 w-5" />
        Split the Bill
      </button>

      <button
        onClick={() => onChangeTab("optimize")}
        className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors sm:text-base ${
          activeTab === "optimize"
            ? "border-orange-400 text-orange-500"
            : "border-transparent text-slate-400 hover:text-slate-800"
        }`}
      >
        <Map className="h-5 w-5" />
        Optimize the Trip
      </button>
    </div>
  );
}