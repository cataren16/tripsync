"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BedDouble,
  CalendarDays,
  Clock3,
  Route,
  Sparkles,
} from "lucide-react";
import type {
  AccommodationPlanDayUI,
  ItineraryConfigUI,
  TripPlaceUI,
} from "@/components/TripDetails/OptimizeTripTab";

type ItineraryConfigPanelProps = {
  placesCount: number;
  places: TripPlaceUI[];
  onGenerate: (config: ItineraryConfigUI) => void;
  disabled?: boolean;
};

function minutesToTimeInputValue(totalMinutes: number) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const minutes = String(totalMinutes % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function timeInputValueToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function buildAccommodationPlan(
  daysCount: number,
  previousPlan: AccommodationPlanDayUI[] = []
) {
  return Array.from({ length: daysCount }, (_, index) => {
    const dayNumber = index + 1;
    const existingDay = previousPlan.find((day) => day.dayNumber === dayNumber);

    return {
      dayNumber,
      startAccommodationPlaceId: existingDay?.startAccommodationPlaceId || "",
      endAccommodationPlaceId: existingDay?.endAccommodationPlaceId || "",
    };
  });
}

export default function ItineraryConfigPanel({
  placesCount,
  places,
  onGenerate,
  disabled = false,
}: ItineraryConfigPanelProps) {
  const hotelPlaces = useMemo(
    () => places.filter((place) => place.category === "HOTEL"),
    [places]
  );

  const [title, setTitle] = useState("Plan principal");
  const [daysCount, setDaysCount] = useState(2);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [pace, setPace] = useState<"RELAXED" | "BALANCED" | "INTENSIVE">(
    "BALANCED"
  );
  const [transportMode, setTransportMode] = useState<
    "WALKING" | "DRIVING" | "PUBLIC_TRANSPORT" | "MIXED"
  >("WALKING");
  const [includeLunchBreak, setIncludeLunchBreak] = useState(true);
  const [includeDinnerBreak, setIncludeDinnerBreak] = useState(false);
  const [maxPlacesPerDay, setMaxPlacesPerDay] = useState(3);
  const [applySameAccommodationForAllDays, setApplySameAccommodationForAllDays] =
    useState(true);

  const [accommodationPlan, setAccommodationPlan] = useState<
    AccommodationPlanDayUI[]
  >(() => buildAccommodationPlan(2));

  const [error, setError] = useState("");

  useEffect(() => {
    setAccommodationPlan((currentPlan) => {
      const nextPlan = buildAccommodationPlan(daysCount, currentPlan);

      if (applySameAccommodationForAllDays && nextPlan.length > 0) {
        const firstDay = nextPlan[0];

        return nextPlan.map((day) => ({
          ...day,
          startAccommodationPlaceId: firstDay.startAccommodationPlaceId,
          endAccommodationPlaceId: firstDay.endAccommodationPlaceId,
        }));
      }

      return nextPlan;
    });
  }, [daysCount, applySameAccommodationForAllDays]);

  function updateAccommodationDay(
    dayNumber: number,
    field: "startAccommodationPlaceId" | "endAccommodationPlaceId",
    value: string
  ) {
    setAccommodationPlan((currentPlan) => {
      const updatedPlan = currentPlan.map((day) =>
        day.dayNumber === dayNumber
          ? {
              ...day,
              [field]: value,
            }
          : day
      );

      if (applySameAccommodationForAllDays) {
        const updatedSelectedDay = updatedPlan.find(
          (day) => day.dayNumber === dayNumber
        );

        if (!updatedSelectedDay) {
          return updatedPlan;
        }

        return updatedPlan.map((day) => ({
          ...day,
          startAccommodationPlaceId:
            updatedSelectedDay.startAccommodationPlaceId,
          endAccommodationPlaceId: updatedSelectedDay.endAccommodationPlaceId,
        }));
      }

      return updatedPlan;
    });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Titlul itinerariului este obligatoriu.");
      return;
    }

    const startTimeMinutes = timeInputValueToMinutes(startTime);
    const endTimeMinutes = timeInputValueToMinutes(endTime);

    if (endTimeMinutes <= startTimeMinutes) {
      setError("Ora de sfârșit trebuie să fie după ora de început.");
      return;
    }

    onGenerate({
      title: title.trim(),
      daysCount,
      startTimeMinutes,
      endTimeMinutes,
      pace,
      transportMode,
      includeLunchBreak,
      includeDinnerBreak,
      maxPlacesPerDay,
      accommodationPlan,
    });
  }

  return (
    <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-extrabold text-slate-900">
          Configurare itinerariu
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Setează zilele, ritmul, transportul și cazarea pentru fiecare zi.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Titlu itinerariu
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Număr zile
          </label>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <CalendarDays className="h-4 w-4 text-rose-500" />
            <input
              type="number"
              min="1"
              max="14"
              value={daysCount}
              onChange={(e) =>
                setDaysCount(Math.max(1, Math.min(14, Number(e.target.value) || 1)))
              }
              className="w-full bg-transparent text-sm text-slate-800 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
              Start
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <Clock3 className="h-4 w-4 text-sky-500" />
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
              Sfârșit
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
              <Clock3 className="h-4 w-4 text-orange-500" />
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-800 outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Ritm
          </label>
          <select
            value={pace}
            onChange={(e) =>
              setPace(e.target.value as "RELAXED" | "BALANCED" | "INTENSIVE")
            }
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none"
          >
            <option value="RELAXED">Relaxed</option>
            <option value="BALANCED">Balanced</option>
            <option value="INTENSIVE">Intensive</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Transport
          </label>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Route className="h-4 w-4 text-emerald-500" />
            <select
              value={transportMode}
              onChange={(e) =>
                setTransportMode(
                  e.target.value as
                    | "WALKING"
                    | "DRIVING"
                    | "PUBLIC_TRANSPORT"
                    | "MIXED"
                )
              }
              className="w-full bg-transparent text-sm text-slate-800 outline-none"
            >
              <option value="WALKING">Walking</option>
              <option value="DRIVING">Driving</option>
              <option value="PUBLIC_TRANSPORT">Public transport</option>
              <option value="MIXED">Mixed</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Max locuri / zi
          </label>
          <input
            type="number"
            min="1"
            max="10"
            value={maxPlacesPerDay}
            onChange={(e) =>
              setMaxPlacesPerDay(
                Math.max(1, Math.min(10, Number(e.target.value) || 1))
              )
            }
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <BedDouble className="h-4 w-4 text-violet-500" />
            <h3 className="text-sm font-bold text-slate-800">Cazare pe zile</h3>
          </div>

          {hotelPlaces.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nu ai adăugat încă locuri de tip hotel / cazare.
            </p>
          ) : (
            <div className="space-y-4">
              <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={applySameAccommodationForAllDays}
                  onChange={(e) =>
                    setApplySameAccommodationForAllDays(e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300"
                />
                Aplică aceeași cazare pentru toate zilele
              </label>

              {accommodationPlan.map((day) => (
                <div
                  key={day.dayNumber}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="mb-3 text-sm font-bold text-slate-800">
                    Ziua {day.dayNumber}
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                        Pleacă de la
                      </label>
                      <select
                        value={day.startAccommodationPlaceId}
                        onChange={(e) =>
                          updateAccommodationDay(
                            day.dayNumber,
                            "startAccommodationPlaceId",
                            e.target.value
                          )
                        }
                        disabled={applySameAccommodationForAllDays && day.dayNumber !== 1}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none disabled:opacity-60"
                      >
                        <option value="">Fără cazare de start</option>
                        {hotelPlaces.map((hotel) => (
                          <option key={hotel.id} value={hotel.id}>
                            {hotel.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                        Ajunge la
                      </label>
                      <select
                        value={day.endAccommodationPlaceId}
                        onChange={(e) =>
                          updateAccommodationDay(
                            day.dayNumber,
                            "endAccommodationPlaceId",
                            e.target.value
                          )
                        }
                        disabled={applySameAccommodationForAllDays && day.dayNumber !== 1}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none disabled:opacity-60"
                      >
                        <option value="">Fără cazare de final</option>
                        {hotelPlaces.map((hotel) => (
                          <option key={hotel.id} value={hotel.id}>
                            {hotel.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <label className="mb-3 flex items-center gap-3 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeLunchBreak}
              onChange={(e) => setIncludeLunchBreak(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Include lunch break
          </label>

          <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeDinnerBreak}
              onChange={(e) => setIncludeDinnerBreak(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Include dinner break
          </label>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4" />
            <p>
              Pentru walking și driving, ordinea locurilor este optimizată după
              selecția pe zile. Pentru transport public și mixed, logica va fi
              extinsă ulterior.
            </p>
          </div>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={disabled || placesCount === 0}
          className="w-full rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 px-5 py-3 font-bold text-white shadow-lg shadow-rose-500/20 transition hover:from-rose-400 hover:to-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
        >
          Generează itinerariul
        </button>
      </form>
    </section>
  );
}