"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Flag,
  Minus,
  Pin,
  Plus,
  Search,
} from "lucide-react";

type AddPlaceFormProps = {
  tripId: string;
  onPlaceAdded: () => void;
};

type PlaceSuggestion = {
  place?: string;
  placeId: string;
  text: string;
  mainText: string;
  secondaryText: string;
};

type SelectedGooglePlace = {
  externalPlaceId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  primaryType?: string | null;
  types?: string[];
};

type TripPlaceCategoryUI =
  | "ATTRACTION"
  | "RESTAURANT"
  | "CAFE"
  | "HOTEL"
  | "VIEWPOINT"
  | "MUSEUM"
  | "PARK"
  | "SHOP"
  | "OTHER";

type PriorityLevelUI = "LOW" | "MEDIUM" | "HIGH";

function mapGoogleTypeToTripCategory(
  primaryType?: string | null,
  types: string[] = []
): TripPlaceCategoryUI {
  const allTypes = [primaryType, ...types].filter(Boolean) as string[];

  if (
    allTypes.includes("restaurant") ||
    allTypes.includes("meal_takeaway") ||
    allTypes.includes("meal_delivery") ||
    allTypes.includes("food_court") ||
    allTypes.includes("bar") ||
    allTypes.includes("bakery")
  ) {
    return "RESTAURANT";
  }

  if (
    allTypes.includes("cafe") ||
    allTypes.includes("coffee_shop")
  ) {
    return "CAFE";
  }

  if (
    allTypes.includes("lodging") ||
    allTypes.includes("hotel") ||
    allTypes.includes("resort_hotel")
  ) {
    return "HOTEL";
  }

  if (
    allTypes.includes("museum") ||
    allTypes.includes("art_gallery")
  ) {
    return "MUSEUM";
  }

  if (
    allTypes.includes("park") ||
    allTypes.includes("national_park")
  ) {
    return "PARK";
  }

  if (
    allTypes.includes("tourist_attraction") ||
    allTypes.includes("historical_landmark") ||
    allTypes.includes("monument")
  ) {
    return "ATTRACTION";
  }

  if (
    allTypes.includes("shopping_mall") ||
    allTypes.includes("store")
  ) {
    return "SHOP";
  }

  return "OTHER";
}

function getCategoryLabel(category: TripPlaceCategoryUI) {
  switch (category) {
    case "RESTAURANT":
      return "Restaurant";
    case "CAFE":
      return "Cafenea";
    case "MUSEUM":
      return "Muzeu";
    case "PARK":
      return "Parc";
    case "HOTEL":
      return "Cazare";
    case "ATTRACTION":
      return "Atracție";
    case "VIEWPOINT":
      return "Punct de belvedere";
    case "SHOP":
      return "Magazin";
    case "OTHER":
    default:
      return "Alt tip";
  }
}

function mapPriorityLevelToNumber(priorityLevel: PriorityLevelUI) {
  switch (priorityLevel) {
    case "LOW":
      return 1;
    case "HIGH":
      return 5;
    case "MEDIUM":
    default:
      return 3;
  }
}

function getPriorityLabel(priorityLevel: PriorityLevelUI) {
  switch (priorityLevel) {
    case "LOW":
      return "Mică";
    case "HIGH":
      return "Mare";
    case "MEDIUM":
    default:
      return "Medie";
  }
}

function clampDuration(value: number) {
  if (Number.isNaN(value)) {
    return 60;
  }

  if (value < 5) {
    return 5;
  }

  if (value > 480) {
    return 480;
  }

  return value;
}

function normalizeDurationStep(value: number) {
  const safeValue = clampDuration(value);
  return Math.round(safeValue / 5) * 5;
}

export default function AddPlaceForm({
  tripId,
  onPlaceAdded,
}: AddPlaceFormProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [selectedPlace, setSelectedPlace] =
    useState<SelectedGooglePlace | null>(null);

  const [category, setCategory] = useState<TripPlaceCategoryUI>("ATTRACTION");
  const [visitDurationMinutes, setVisitDurationMinutes] = useState(60);
  const [priorityLevel, setPriorityLevel] = useState<PriorityLevelUI>("MEDIUM");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  const [isInputFocused, setIsInputFocused] = useState(false);
  const [suppressSuggestions, setSuppressSuggestions] = useState(false);

  const sessionToken = useMemo(() => crypto.randomUUID(), []);

  useEffect(() => {
    if (!isInputFocused || suppressSuggestions) {
      return;
    }

    if (searchQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();

    const timeout = setTimeout(async () => {
      try {
        setSearchLoading(true);

        const response = await fetch(
          `/api/places/autocomplete?q=${encodeURIComponent(
            searchQuery
          )}&sessionToken=${sessionToken}`,
          {
            method: "GET",
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setSuggestions([]);
          return;
        }

        setSuggestions(data.suggestions || []);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          console.log("Autocomplete fetch error:", error);
        }
        setSuggestions([]);
      } finally {
        setSearchLoading(false);
      }
    }, 350);

    return () => {
      controller.abort();
      clearTimeout(timeout);
    };
  }, [searchQuery, sessionToken, isInputFocused, suppressSuggestions]);

  async function handleSelectSuggestion(suggestion: PlaceSuggestion) {
    try {
      setError("");
      setSearchLoading(true);

      const response = await fetch("/api/places/details", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          placeId: suggestion.placeId,
          sessionToken,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Nu s-au putut încărca detaliile locului.");
        return;
      }

      const place = data.place;

      const normalizedPlace: SelectedGooglePlace = {
        externalPlaceId: place.externalPlaceId,
        name: place.name,
        address: place.address,
        latitude: Number(place.latitude),
        longitude: Number(place.longitude),
        primaryType: place.primaryType,
        types: place.types || [],
      };

      setSelectedPlace(normalizedPlace);
      setSearchQuery(place.name);
      setSuggestions([]);
      setSuppressSuggestions(true);
      setIsInputFocused(false);

      const detectedCategory = mapGoogleTypeToTripCategory(
        place.primaryType,
        place.types || []
      );
      setCategory(detectedCategory);
    } catch (error) {
      console.log("Select suggestion error:", error);
      setError("A apărut o eroare la selectarea locului.");
    } finally {
      setSearchLoading(false);
    }
  }

  function handleDecreaseDuration() {
    setVisitDurationMinutes((current) =>
      normalizeDurationStep(clampDuration(current - 5))
    );
  }

  function handleIncreaseDuration() {
    setVisitDurationMinutes((current) =>
      normalizeDurationStep(clampDuration(current + 5))
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!selectedPlace) {
      setError("Te rog selectează un loc din sugestii.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/trips/${tripId}/places`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: selectedPlace.name,
          address: selectedPlace.address,
          latitude: selectedPlace.latitude,
          longitude: selectedPlace.longitude,
          externalPlaceId: selectedPlace.externalPlaceId,
          sourceProvider: "GOOGLE",
          category,
          visitDurationMinutes,
          priority: mapPriorityLevelToNumber(priorityLevel),
          notes: "",
          isPinned,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Nu s-a putut adăuga locul.");
        setLoading(false);
        return;
      }

      setSearchQuery("");
      setSuggestions([]);
      setSelectedPlace(null);
      setCategory("ATTRACTION");
      setVisitDurationMinutes(60);
      setPriorityLevel("MEDIUM");
      setSuppressSuggestions(false);
      setIsInputFocused(false);
      setIsPinned(false);

      onPlaceAdded();
    } catch (error) {
      console.log("Add place form error:", error);
      setError("A apărut o eroare de rețea.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="relative">
        <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Caută un loc
        </label>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <Search className="h-4 w-4 text-rose-500" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => {
              setIsInputFocused(true);
              setSuppressSuggestions(false);
            }}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSelectedPlace(null);
              setSuppressSuggestions(false);
            }}
            placeholder="Ex: Colosseum, Vatican Museums, Eiffel Tower"
            className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
        </div>

        {searchLoading ? (
          <div className="mt-2 text-xs font-medium text-slate-500">
            Se caută sugestii...
          </div>
        ) : null}

        {isInputFocused && !suppressSuggestions && suggestions.length > 0 ? (
          <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.placeId}
                type="button"
                onClick={() => handleSelectSuggestion(suggestion)}
                className="block w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 last:border-b-0"
              >
                <div className="text-sm font-semibold text-slate-800">
                  {suggestion.mainText || suggestion.text}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {suggestion.secondaryText}
                </div>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {selectedPlace ? (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div className="min-w-0">
              <div className="font-semibold text-emerald-800">
                {selectedPlace.name}
              </div>
              <div className="mt-1 text-sm text-emerald-700">
                {selectedPlace.address}
              </div>
              <div className="mt-2 inline-flex rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                Categorie detectată: {getCategoryLabel(category)}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <label className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-800">
              Marchează ca must-see
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Locurile must-see au prioritate maximă în planificare.
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsPinned((current) => !current)}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              isPinned
                ? "bg-rose-100 text-rose-700"
                : "bg-white text-slate-600 border border-slate-200"
            }`}
          >
            <Pin className="h-3.5 w-3.5" />
            {isPinned ? "Activ" : "Inactiv"}
          </button>
        </label>
      </div>

      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Prioritate
        </label>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2">
          <div className="mb-2 flex items-center gap-2 px-2 text-slate-700">
            <Flag className="h-4 w-4 text-orange-500" />
            <span className="text-sm font-medium">
              Nivel selectat: {getPriorityLabel(priorityLevel)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPriorityLevel("LOW")}
              className={`rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                priorityLevel === "LOW"
                  ? "bg-white text-slate-900 shadow-sm ring-2 ring-slate-200"
                  : "bg-transparent text-slate-600 hover:bg-white/70"
              }`}
            >
              Mică
            </button>

            <button
              type="button"
              onClick={() => setPriorityLevel("MEDIUM")}
              className={`rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                priorityLevel === "MEDIUM"
                  ? "bg-white text-slate-900 shadow-sm ring-2 ring-slate-200"
                  : "bg-transparent text-slate-600 hover:bg-white/70"
              }`}
            >
              Medie
            </button>

            <button
              type="button"
              onClick={() => setPriorityLevel("HIGH")}
              className={`rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
                priorityLevel === "HIGH"
                  ? "bg-white text-slate-900 shadow-sm ring-2 ring-slate-200"
                  : "bg-transparent text-slate-600 hover:bg-white/70"
              }`}
            >
              Mare
            </button>
          </div>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Durată estimată
        </label>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-700">
              <Clock3 className="h-4 w-4 text-sky-500" />
              <span className="text-sm font-medium">Timp recomandat</span>
            </div>

            <div className="text-xs font-semibold text-slate-500">în minute</div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={handleDecreaseDuration}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
              aria-label="Scade durata"
            >
              <Minus className="h-4 w-4" />
            </button>

            <div className="flex-1 rounded-2xl bg-white px-4 py-3 text-center shadow-sm">
              <div className="text-xl font-extrabold text-slate-900">
                {visitDurationMinutes}
              </div>
              <div className="text-xs font-medium text-slate-500">minute</div>
            </div>

            <button
              type="button"
              onClick={handleIncreaseDuration}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
              aria-label="Crește durata"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading || !selectedPlace}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 px-5 py-3 font-bold text-white shadow-lg shadow-rose-500/20 transition hover:from-rose-400 hover:to-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
      >
        <Plus className="h-4 w-4" />
        {loading ? "Se adaugă..." : "Adaugă loc"}
      </button>
    </form>
  );
}