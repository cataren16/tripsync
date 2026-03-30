"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Ticket } from "lucide-react";

type JoinTripModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function JoinTripModal({
  open,
  onClose,
}: JoinTripModalProps) {
  const router = useRouter();

  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) {
    return null;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!inviteCode.trim()) {
      setError("Te rog introdu codul de invitație.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/trips/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inviteCode: inviteCode.trim().toUpperCase(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Nu te-ai putut alătura trip-ului.");
        setLoading(false);
        return;
      }

      setInviteCode("");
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
      <div className="w-full max-w-lg rounded-[28px] border border-white/70 bg-white/80 p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Alătură-te unui trip
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Introdu codul de invitație primit de la organizator pentru a intra
              în călătorie.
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
              Cod de invitație
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/70 px-4 py-3 shadow-sm">
              <Ticket size={18} className="text-orange-400" />
              <input
                type="text"
                placeholder="Ex: H3K9XP"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="w-full bg-transparent text-slate-800 uppercase outline-none placeholder:text-slate-400"
              />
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
              {loading ? "Se procesează..." : "Intră în trip"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}