"use client";

import { useEffect, useState } from "react";
import {
  Calculator,
  MapPin,
  Coffee,
  Bus,
  Ticket,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";

type RaspunsOrase = {
  success: boolean;
  cities: string[];
};

type RaspunsPredictie = {
  success: boolean;
  fallback?: boolean;
  error?: string;
  predictedTotalCost?: number;
  costuriBaza?: {
    masa: number;
    transport: number;
    activitate: number;
    cafea: number;
  };
};

type NivelSelectat = "low" | "medium" | "high";

export default function BudgetPredictor() {
  const [orase, setOrase] = useState<string[]>([]);
  const [incarcareOrase, setIncarcareOrase] = useState(true);

  const [oras, setOras] = useState("");
  const [zile, setZile] = useState(5);
  const [mesePeZi, setMesePeZi] = useState(1);
  const [activitatiPeZi, setActivitatiPeZi] = useState(1);
  const [transportUsage, setTransportUsage] = useState<NivelSelectat>("medium");
  const [extra, setExtra] = useState<NivelSelectat>("medium");
  const [tipBuget, setTipBuget] = useState<NivelSelectat>("medium");

  const [incarcarePredictie, setIncarcarePredictie] = useState(false);
  const [rezultat, setRezultat] = useState<RaspunsPredictie | null>(null);

  useEffect(() => {
    async function incarcaOrase() {
      try {
        const raspuns = await fetch("/api/budget/cities");
        const date: RaspunsOrase = await raspuns.json();

        if (date.success) {
          setOrase(date.cities);

          if (date.cities.length > 0) {
            setOras(date.cities[0]);
          }
        }
      } catch (error) {
        console.error("Eroare la incarcarea oraselor:", error);
      } finally {
        setIncarcareOrase(false);
      }
    }

    incarcaOrase();
  }, []);

  async function calculeazaBuget(e: React.FormEvent) {
    e.preventDefault();
    setIncarcarePredictie(true);
    setRezultat(null);

    const mapareNivel = {
      low: 1,
      medium: 2,
      high: 3,
    };

    try {
      const raspuns = await fetch("/api/budget/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          city: oras,
          days: zile,
          mealsPerDay: mesePeZi,
          activitiesPerDay: activitatiPeZi,
          transportUsage: mapareNivel[transportUsage],
          extra: mapareNivel[extra],
          budgetType: tipBuget,
        }),
      });

      const date: RaspunsPredictie = await raspuns.json();
      setRezultat(date);
    } catch (error) {
      console.error("Eroare la predictie:", error);
      setRezultat({
        success: false,
        error: "A apărut o eroare la calcularea bugetului.",
      });
    } finally {
      setIncarcarePredictie(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/trips"
          className="inline-flex items-center gap-2 rounded-xl border border-white/80 bg-white/70 px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:text-orange-500"
        >
          <ArrowLeft size={16} />
          Înapoi la dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <form
          onSubmit={calculeazaBuget}
          className="rounded-3xl border border-white/80 bg-white/70 p-6 shadow-[0_8px_32px_rgba(0,0,0,0.04)] backdrop-blur-xl sm:p-8"
        >
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-lg">
              <Calculator size={20} />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Formular de predicție
              </h2>
              <p className="text-sm text-slate-500">
                Completează câmpurile de mai jos.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Oraș
              </label>
              <select
                value={oras}
                onChange={(e) => setOras(e.target.value)}
                disabled={incarcareOrase}
                className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-4 text-slate-800 outline-none transition focus:border-orange-300"
              >
                {orase.map((orasCurent) => (
                  <option key={orasCurent} value={orasCurent}>
                    {orasCurent}
                  </option>
                ))}
              </select>
            </div>

            <CampStepper
              label="Număr zile"
              valoare={zile}
              setValoare={setZile}
              min={1}
              max={30}
            />

            <CampStepper
              label="Mese pe zi"
              valoare={mesePeZi}
              setValoare={setMesePeZi}
              min={1}
              max={5}
            />

            <CampStepper
              label="Activități pe zi"
              valoare={activitatiPeZi}
              setValoare={setActivitatiPeZi}
              min={0}
              max={5}
            />

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Transport
              </label>
              <select
                value={transportUsage}
                onChange={(e) =>
                  setTransportUsage(e.target.value as NivelSelectat)
                }
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-slate-800 outline-none transition focus:border-orange-300"
              >
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Extra
              </label>
              <select
                value={extra}
                onChange={(e) => setExtra(e.target.value as NivelSelectat)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-slate-800 outline-none transition focus:border-orange-300"
              >
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Tip buget
              </label>
              <select
                value={tipBuget}
                onChange={(e) => setTipBuget(e.target.value as NivelSelectat)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-4 text-slate-800 outline-none transition focus:border-orange-300"
              >
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={incarcarePredictie || incarcareOrase || !oras}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 px-6 py-4 font-bold text-white shadow-xl shadow-rose-500/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-rose-500/30 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Calculator size={18} />
            {incarcarePredictie ? "Se calculează..." : "Calculează bugetul"}
          </button>
        </form>

        <div className="rounded-3xl border border-white/80 bg-white/70 p-6 shadow-[0_8px_32px_rgba(0,0,0,0.04)] backdrop-blur-xl sm:p-8">
          <h3 className="mb-6 text-2xl font-bold text-slate-900">
            Rezultatul estimării
          </h3>

          {!rezultat && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-sm leading-6 text-slate-500">
              Completează formularul și apasă pe buton pentru a vedea estimarea
              totală a bugetului.
            </div>
          )}

          {rezultat && !rezultat.success && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 p-5 text-rose-600">
              {rezultat.error || "Nu s-a putut calcula bugetul."}
            </div>
          )}

          {rezultat?.success && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-xl">
                <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-300">
                  Buget estimat
                </p>
                <p className="text-4xl font-extrabold">
                  € {rezultat.predictedTotalCost?.toFixed(2)}
                </p>
              </div>

              {rezultat.costuriBaza && (
                <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-5">
                  <p className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-500">
                    Costuri de bază folosite
                  </p>

                  <div className="space-y-3">
                    <LinieCost
                      icon={<MapPin size={16} />}
                      label="Masă"
                      valoare={rezultat.costuriBaza.masa}
                    />
                    <LinieCost
                      icon={<Bus size={16} />}
                      label="Transport"
                      valoare={rezultat.costuriBaza.transport}
                    />
                    <LinieCost
                      icon={<Ticket size={16} />}
                      label="Activitate"
                      valoare={rezultat.costuriBaza.activitate}
                    />
                    <LinieCost
                      icon={<Coffee size={16} />}
                      label="Cafea"
                      valoare={rezultat.costuriBaza.cafea}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type CampStepperProps = {
  label: string;
  valoare: number;
  setValoare: (valoare: number) => void;
  min: number;
  max: number;
};

function CampStepper({
  label,
  valoare,
  setValoare,
  min,
  max,
}: CampStepperProps) {
  function scade() {
    if (valoare > min) {
      setValoare(valoare - 1);
    }
  }

  function creste() {
    if (valoare < max) {
      setValoare(valoare + 1);
    }
  }

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>

      <div className="flex items-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={scade}
          className="flex h-14 w-14 items-center justify-center border-r border-slate-200 text-xl font-bold text-slate-500 transition hover:bg-slate-50 hover:text-orange-500"
        >
          -
        </button>

        <div className="flex-1 text-center text-lg font-semibold text-slate-800">
          {valoare}
        </div>

        <button
          type="button"
          onClick={creste}
          className="flex h-14 w-14 items-center justify-center border-l border-slate-200 text-xl font-bold text-slate-500 transition hover:bg-slate-50 hover:text-orange-500"
        >
          +
        </button>
      </div>
    </div>
  );
}

type LinieCostProps = {
  icon: React.ReactNode;
  label: string;
  valoare: number;
};

function LinieCost({ icon, label, valoare }: LinieCostProps) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3">
      <div className="flex items-center gap-3 text-slate-600">
        <span className="text-orange-500">{icon}</span>
        <span className="font-medium">{label}</span>
      </div>
      <span className="font-bold text-slate-900">€ {valoare.toFixed(2)}</span>
    </div>
  );
}