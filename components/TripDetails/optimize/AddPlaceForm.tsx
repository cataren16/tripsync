"use client";

import { useEffect, useMemo, useState } from "react";
import { MapPin, Clock3, Flag, StickyNote, Plus, Search, CheckCircle2 } from "lucide-react";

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

function mapGoogleTypeToTripCategory(primaryType?: string | null) {
  switch (primaryType) {
    case "restaurant":
      return "RESTAURANT";
    case "cafe":
      return "CAFE";
    case "museum":
      return "MUSEUM";
    case "park":
      return "PARK";
    case "lodging":
    case "hotel":
      return "HOTEL";
    case "tourist_attraction":
    case "historical_landmark":
      return "ATTRACTION";
    default:
      return "OTHER";
  }
}

export default function AddPlaceForm({
  tripId,
  onPlaceAdded,
}: AddPlaceFormProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState<SelectedGooglePlace | null>(null);

  const [category, setCategory] = useState("ATTRACTION");
  const [visitDurationMinutes, setVisitDurationMinutes] = useState("60");
  const [priority, setPriority] = useState("3");
  const [notes, setNotes] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      setCategory(mapGoogleTypeToTripCategory(place.primaryType));
    } catch (error) {
      console.log("Select suggestion error:", error);
      setError("A apărut o eroare la selectarea locului.");
    } finally {
      setSearchLoading(false);
    }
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
          visitDurationMinutes: Number(visitDurationMinutes),
          priority: Number(priority),
          notes,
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
      setVisitDurationMinutes("60");
      setPriority("3");
      setNotes("");
      setIsPinned(false);
      setSuppressSuggestions(false);
      setIsInputFocused(false);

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
            <div>
              <div className="font-semibold text-emerald-800">
                {selectedPlace.name}
              </div>
              <div className="mt-1 text-sm text-emerald-700">
                {selectedPlace.address}
              </div>
              <div className="mt-2 text-xs text-emerald-700">
                Lat: {selectedPlace.latitude} · Lng: {selectedPlace.longitude}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Categorie
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none"
          >
            <option value="ATTRACTION">Attraction</option>
            <option value="RESTAURANT">Restaurant</option>
            <option value="CAFE">Cafe</option>
            <option value="HOTEL">Hotel</option>
            <option value="VIEWPOINT">Viewpoint</option>
            <option value="MUSEUM">Museum</option>
            <option value="PARK">Park</option>
            <option value="SHOP">Shop</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
            Prioritate
          </label>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Flag className="h-4 w-4 text-orange-500" />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full bg-transparent text-sm text-slate-800 outline-none"
            >
              <option value="1">1 - mică</option>
              <option value="2">2</option>
              <option value="3">3 - medie</option>
              <option value="4">4</option>
              <option value="5">5 - mare</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Durată estimată
        </label>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <Clock3 className="h-4 w-4 text-sky-500" />
          <input
            type="number"
            min="15"
            max="480"
            step="15"
            value={visitDurationMinutes}
            onChange={(e) => setVisitDurationMinutes(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-800 outline-none"
          />
          <span className="text-xs font-semibold text-slate-500">minute</span>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Note
        </label>
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <StickyNote className="mt-0.5 h-4 w-4 text-amber-500" />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Ex: must-see, panoramic, bun pentru seară"
            className="w-full resize-none bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={isPinned}
          onChange={(e) => setIsPinned(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300"
        />
        Marchează ca must-see / pinned
      </label>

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