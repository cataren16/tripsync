"use client";

export default function OptimizeGeneratingState() {
  return (
    <div className="flex min-h-[440px] flex-col items-center justify-center text-center">
      <div className="mb-5 h-16 w-16 animate-spin rounded-full border-4 border-rose-500 border-t-transparent" />
      <h3 className="text-2xl font-extrabold text-slate-900">
        Generăm itinerariul
      </h3>
      <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
        Construim un plan inițial pe zile, pe baza locurilor și configurării tale.
      </p>
    </div>
  );
}