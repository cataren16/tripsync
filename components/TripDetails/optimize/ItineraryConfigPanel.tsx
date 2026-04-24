"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BedDouble,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock3,
  Minus,
  Plus,
  Route,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import type {
  AccommodationPlanDayUI,
  ItineraryConfigUI,
  MealPlanDayUI,
  TripPlaceUI,
} from "@/components/TripDetails/OptimizeTripTab";

type ItineraryConfigPanelProps = {
  placesCount: number;
  places: TripPlaceUI[];
  onGenerate: (config: ItineraryConfigUI) => void;
  disabled?: boolean;
};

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

function buildMealPlan(
  daysCount: number,
  previousPlan: MealPlanDayUI[] = []
) {
  return Array.from({ length: daysCount }, (_, index) => {
    const dayNumber = index + 1;
    const existingDay = previousPlan.find((day) => day.dayNumber === dayNumber);

    return {
      dayNumber,
      lunchPlaceId: existingDay?.lunchPlaceId || "",
      dinnerPlaceId: existingDay?.dinnerPlaceId || "",
    };
  });
}

function clampValue(value: number, min: number, max: number) {
  if (Number.isNaN(value)) {
    return min;
  }

  if (value < min) {
    return min;
  }

  if (value > max) {
    return max;
  }

  return value;
}

type SelectorOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedSelectorProps<T extends string> = {
  label: string;
  icon?: React.ReactNode;
  value: T;
  options: SelectorOption<T>[];
  onChange: (value: T) => void;
};

function SegmentedSelector<T extends string>({
  label,
  icon,
  value,
  options,
  onChange,
}: SegmentedSelectorProps<T>) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
        {label}
      </label>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2">
        <div className="mb-2 flex items-center gap-2 px-2 text-slate-700">
          {icon}
          <span className="text-sm font-medium">Alege o variantă</span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {options.map((option) => {
            const isActive = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange(option.value)}
                className={`rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? "bg-white text-rose-600 shadow-sm ring-2 ring-rose-100"
                    : "bg-transparent text-slate-600 hover:bg-white/80"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type StepperFieldProps = {
  label: string;
  icon?: React.ReactNode;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

function StepperField({
  label,
  icon,
  value,
  min,
  max,
  onChange,
}: StepperFieldProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
        {label}
      </label>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
        <div className="mb-3 flex items-center gap-2 text-slate-700">
          {icon}
          <span className="text-sm font-medium">Ajustează valoarea</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChange(clampValue(value - 1, min, max))}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
            aria-label={`Scade ${label}`}
          >
            <Minus className="h-4 w-4" />
          </button>

          <div className="flex-1 rounded-2xl bg-white px-4 py-3 text-center shadow-sm">
            <div className="text-xl font-extrabold text-slate-900">{value}</div>
          </div>

          <button
            type="button"
            onClick={() => onChange(clampValue(value + 1, min, max))}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
            aria-label={`Crește ${label}`}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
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

  const restaurantPlaces = useMemo(
    () =>
      places.filter(
        (place) =>
          place.category === "RESTAURANT" || place.category === "CAFE"
      ),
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

  const [maxPlacesPerDay, setMaxPlacesPerDay] = useState(3);

  const [applySameAccommodationForAllDays, setApplySameAccommodationForAllDays] =
    useState(true);

  const [applySameMealsForAllDays, setApplySameMealsForAllDays] = useState(true);

  const [accommodationPlan, setAccommodationPlan] = useState<
    AccommodationPlanDayUI[]
  >(() => buildAccommodationPlan(2));

  const [mealPlan, setMealPlan] = useState<MealPlanDayUI[]>(() =>
    buildMealPlan(2)
  );

  const [isAccommodationOpen, setIsAccommodationOpen] = useState(true);
  const [isMealsOpen, setIsMealsOpen] = useState(true);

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

  useEffect(() => {
    setMealPlan((currentPlan) => {
      const nextPlan = buildMealPlan(daysCount, currentPlan);

      if (applySameMealsForAllDays && nextPlan.length > 0) {
        const firstDay = nextPlan[0];

        return nextPlan.map((day) => ({
          ...day,
          lunchPlaceId: firstDay.lunchPlaceId,
          dinnerPlaceId: firstDay.dinnerPlaceId,
        }));
      }

      return nextPlan;
    });
  }, [daysCount, applySameMealsForAllDays]);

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

  function updateMealDay(
    dayNumber: number,
    field: "lunchPlaceId" | "dinnerPlaceId",
    value: string
  ) {
    setMealPlan((currentPlan) => {
      const updatedPlan = currentPlan.map((day) =>
        day.dayNumber === dayNumber
          ? {
              ...day,
              [field]: value,
            }
          : day
      );

      if (applySameMealsForAllDays) {
        const updatedSelectedDay = updatedPlan.find(
          (day) => day.dayNumber === dayNumber
        );

        if (!updatedSelectedDay) {
          return updatedPlan;
        }

        return updatedPlan.map((day) => ({
          ...day,
          lunchPlaceId: updatedSelectedDay.lunchPlaceId,
          dinnerPlaceId: updatedSelectedDay.dinnerPlaceId,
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
      maxPlacesPerDay,
      accommodationPlan,
      mealPlan,
    });
  }

  return (
    <section className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-extrabold text-slate-900">
          Configurare itinerariu
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Setează zilele, ritmul, transportul, mesele și cazarea.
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

        <StepperField
          label="Număr zile"
          icon={<CalendarDays className="h-4 w-4 text-rose-500" />}
          value={daysCount}
          min={1}
          max={14}
          onChange={setDaysCount}
        />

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

        <SegmentedSelector
          label="Ritm"
          icon={<Sparkles className="h-4 w-4 text-amber-500" />}
          value={pace}
          onChange={setPace}
          options={[
            { value: "RELAXED", label: "Relaxat" },
            { value: "BALANCED", label: "Echilibrat" },
            { value: "INTENSIVE", label: "Intens" },
          ]}
        />

        <SegmentedSelector
          label="Transport"
          icon={<Route className="h-4 w-4 text-emerald-500" />}
          value={transportMode}
          onChange={setTransportMode}
          options={[
            { value: "WALKING", label: "Mers pe jos" },
            { value: "DRIVING", label: "Mașină" },
            { value: "PUBLIC_TRANSPORT", label: "Public" },
            { value: "MIXED", label: "Mixt" },
          ]}
        />

        <StepperField
          label="Număr maxim de obiective / zi"
          icon={<Sparkles className="h-4 w-4 text-orange-500" />}
          value={maxPlacesPerDay}
          min={1}
          max={10}
          onChange={setMaxPlacesPerDay}
        />

        <div className="rounded-2xl border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => setIsMealsOpen((current) => !current)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-100/70"
          >
            <div className="flex items-center gap-3">
              <UtensilsCrossed className="h-4 w-4 text-rose-500" />
              <div>
                <div className="text-sm font-bold text-slate-800">
                  Mese pe zile
                </div>
                <div className="text-xs text-slate-500">
                  Alege restaurante diferite pentru fiecare zi
                </div>
              </div>
            </div>

            <div className="text-slate-500">
              {isMealsOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </div>
          </button>

          {isMealsOpen ? (
            <div className="border-t border-slate-200 px-4 py-4">
              {restaurantPlaces.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nu ai adăugat încă restaurante sau cafenele în trip.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={applySameMealsForAllDays}
                        onChange={(e) =>
                          setApplySameMealsForAllDays(e.target.checked)
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-rose-500"
                      />
                      <div>
                        <div className="text-sm font-bold text-slate-800">
                          Aplică aceleași mese pentru toate zilele
                        </div>
                        <div className="mt-1 text-xs leading-5 text-slate-500">
                          Dacă este activ, ziua 1 controlează automat mesele pentru
                          toate celelalte zile.
                        </div>
                      </div>
                    </label>
                  </div>

                  <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
                    {mealPlan.map((day) => (
                      <div
                        key={day.dayNumber}
                        className="rounded-2xl border border-slate-200 bg-white p-3"
                      >
                        <div className="mb-2 text-lg font-extrabold text-slate-900">
                          Ziua {day.dayNumber}
                        </div>

                        <div className="space-y-2.5">
                          <div>
                            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                              Restaurant pentru prânz
                            </label>
                            <select
                              value={day.lunchPlaceId}
                              onChange={(e) =>
                                updateMealDay(
                                  day.dayNumber,
                                  "lunchPlaceId",
                                  e.target.value
                                )
                              }
                              disabled={
                                applySameMealsForAllDays && day.dayNumber !== 1
                              }
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none disabled:opacity-60"
                            >
                              <option value="">Fără prânz planificat</option>
                              {restaurantPlaces.map((place) => (
                                <option key={place.id} value={place.id}>
                                  {place.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
                              Restaurant pentru cină
                            </label>
                            <select
                              value={day.dinnerPlaceId}
                              onChange={(e) =>
                                updateMealDay(
                                  day.dayNumber,
                                  "dinnerPlaceId",
                                  e.target.value
                                )
                              }
                              disabled={
                                applySameMealsForAllDays && day.dayNumber !== 1
                              }
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none disabled:opacity-60"
                            >
                              <option value="">Fără cină planificată</option>
                              {restaurantPlaces.map((place) => (
                                <option key={place.id} value={place.id}>
                                  {place.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => setIsAccommodationOpen((current) => !current)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-100/70"
          >
            <div className="flex items-center gap-3">
              <BedDouble className="h-4 w-4 text-violet-500" />
              <div>
                <div className="text-sm font-bold text-slate-800">
                  Cazare pe zile
                </div>
                <div className="text-xs text-slate-500">
                  Configurează plecarea și sosirea pentru fiecare zi
                </div>
              </div>
            </div>

            <div className="text-slate-500">
              {isAccommodationOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </div>
          </button>

          {isAccommodationOpen ? (
            <div className="border-t border-slate-200 px-4 py-4">
              {hotelPlaces.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nu ai adăugat încă locuri de tip hotel / cazare.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={applySameAccommodationForAllDays}
                        onChange={(e) =>
                          setApplySameAccommodationForAllDays(e.target.checked)
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-rose-500"
                      />
                      <div>
                        <div className="text-sm font-bold text-slate-800">
                          Aplică aceeași cazare pentru toate zilele
                        </div>
                        <div className="mt-1 text-xs leading-5 text-slate-500">
                          Dacă este activ, ziua 1 controlează automat toate
                          celelalte zile.
                        </div>
                      </div>
                    </label>
                  </div>

                  <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
                    {accommodationPlan.map((day) => (
                      <div
                        key={day.dayNumber}
                        className="rounded-2xl border border-slate-200 bg-white p-3"
                      >
                        <div className="mb-2 text-lg font-extrabold text-slate-900">
                          Ziua {day.dayNumber}
                        </div>

                        <div className="space-y-2.5">
                          <div>
                            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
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
                              disabled={
                                applySameAccommodationForAllDays &&
                                day.dayNumber !== 1
                              }
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none disabled:opacity-60"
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
                            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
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
                              disabled={
                                applySameAccommodationForAllDays &&
                                day.dayNumber !== 1
                              }
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none disabled:opacity-60"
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
                </div>
              )}
            </div>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={disabled || placesCount === 0}
          className="relative isolate flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 px-5 py-3 font-bold text-white shadow-lg shadow-rose-500/20 transition transform-gpu hover:from-rose-400 hover:to-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
        >
          Generează itinerariul
        </button>
      </form>
    </section>
  );
}