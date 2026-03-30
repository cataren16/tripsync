"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, MapPinned, CalendarDays, Luggage } from "lucide-react";

type CreateTripModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function CreateTripModal({
  open,
  onClose,
}: CreateTripModalProps) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [destinationName, setDestinationName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) {
    return null;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!title || !destinationName || !startDate || !endDate) {
      setError("Te rog completează toate câmpurile.");
      return;
    }

    if (endDate < startDate) {
      setError("Data de sfârșit nu poate fi mai mică decât data de început.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/trips", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          destinationName,
          startDate,
          endDate,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Nu s-a putut crea trip-ul.");
        setLoading(false);
        return;
      }

      setTitle("");
      setDestinationName("");
      setStartDate("");
      setEndDate("");
      onClose();
      router.refresh();
    } catch {
      setError("A apărut o eroare de rețea.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-[28px] border border-white/70 bg-white/80 p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Creează un trip nou
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Adaugă detaliile de bază ale călătoriei tale și începe
              planificarea împreună cu grupul.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/70 text-slate-500 transition hover:bg-rose-50 hover:text-rose-500"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Titlul călătoriei
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/70 px-4 py-3 shadow-sm">
              <Luggage size={18} className="text-rose-400" />
              <input
                type="text"
                placeholder="Ex: City Break Barcelona"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Destinație
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/70 px-4 py-3 shadow-sm">
              <MapPinned size={18} className="text-orange-400" />
              <input
                type="text"
                placeholder="Ex: Barcelona, Spania"
                value={destinationName}
                onChange={(e) => setDestinationName(e.target.value)}
                className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Data de început
              </label>
              <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/70 px-4 py-3 shadow-sm">
                <CalendarDays size={18} className="text-rose-400" />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-transparent text-slate-800 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Data de sfârșit
              </label>
              <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/70 px-4 py-3 shadow-sm">
                <CalendarDays size={18} className="text-orange-400" />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-transparent text-slate-800 outline-none"
                />
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-200 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Anulează
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 px-6 py-3 font-semibold text-white shadow-lg shadow-rose-500/20 transition-all duration-300 hover:from-rose-400 hover:to-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Se creează..." : "Creează trip"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}