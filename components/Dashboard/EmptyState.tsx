import { Plus, Link as LinkIcon } from "lucide-react";

type EmptyStateProps = {
  onOpenCreateTrip: () => void;
  onOpenJoinTrip: () => void;
};

export default function EmptyState({
  onOpenCreateTrip,
  onOpenJoinTrip,
}: EmptyStateProps) {
  return (
    <section className="relative z-10 py-16">
      <div className="mx-auto max-w-2xl rounded-[2rem] border border-white/80 bg-white/70 p-10 text-center shadow-[0_8px_32px_rgba(0,0,0,0.04)] backdrop-blur-xl sm:p-12">
        <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-rose-100 to-orange-100">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-md">
            <span className="text-3xl">🧭</span>
          </div>
        </div>

        <h2 className="mb-4 text-3xl font-extrabold text-slate-900">
          Nu ai încă nicio călătorie
        </h2>

        <p className="mx-auto mb-10 max-w-md text-base leading-7 text-slate-600">
          Creează primul tău trip sau introdu un cod de invitație primit de la
          prieteni pentru a începe planificarea.
        </p>

        <div className="flex flex-col justify-center gap-4 sm:flex-row">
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
            className="flex items-center justify-center gap-3 rounded-2xl border-2 border-white/80 bg-white px-8 py-4 font-bold text-slate-700 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:text-orange-500"
          >
            <LinkIcon size={20} />
            Alătură-te cu Cod
          </button>
        </div>
      </div>
    </section>
  );
}