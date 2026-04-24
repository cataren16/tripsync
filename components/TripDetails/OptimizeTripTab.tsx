"use client";

import { useCallback, useEffect, useState } from "react";
import OptimizePlacesPanel from "@/components/TripDetails/optimize/OptimizePlacesPanel";
import OptimizeMainPanel from "@/components/TripDetails/optimize/OptimizeMainPanel";
import ItineraryConfigPanel from "@/components/TripDetails/optimize/ItineraryConfigPanel";

export type TripPlaceUI = {
  id: string;
  tripId: string;
  createdByUserId: string;
  name: string;
  address?: string | null;
  latitude: number;
  longitude: number;
  externalPlaceId?: string | null;
  sourceProvider: "MAPBOX" | "GOOGLE" | "MANUAL";
  category:
    | "ATTRACTION"
    | "RESTAURANT"
    | "CAFE"
    | "HOTEL"
    | "VIEWPOINT"
    | "MUSEUM"
    | "PARK"
    | "SHOP"
    | "OTHER";
  visitDurationMinutes: number;
  priority: number;
  notes?: string | null;
  isPinned: boolean;
};

export type TripItineraryStopUI = {
  id: string;
  itineraryId: string;
  tripPlaceId?: string | null;
  dayNumber: number;
  stopOrder: number;
  type: "PLACE" | "MEAL" | "HOTEL" | "BREAK";
  title: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  startMinute: number;
  endMinute: number;
  travelMinutesFromPrevious?: number | null;
  notes?: string | null;
  category?: string;
};

export type DayItineraryUI = {
  dayNumber: number;
  stops: TripItineraryStopUI[];
  totalStops: number;
  totalHours: number;
};
export type AccommodationPlanDayUI = {
  dayNumber: number;
  startAccommodationPlaceId: string;
  endAccommodationPlaceId: string;
};
export type ExcludedPlaceUI = {
  id: string;
  name: string;
  address?: string | null;
  visitDurationMinutes: number;
  priority: number;
  isPinned: boolean;
};

export type MealPlanDayUI = {
  dayNumber: number;
  lunchPlaceId: string;
  dinnerPlaceId: string;
};


export type ItineraryConfigUI = {
  title: string;
  daysCount: number;
  startTimeMinutes: number;
  endTimeMinutes: number;
  pace: "RELAXED" | "BALANCED" | "INTENSIVE";
  transportMode: "WALKING" | "DRIVING" | "PUBLIC_TRANSPORT" | "MIXED";
  maxPlacesPerDay: number;
  accommodationPlan: AccommodationPlanDayUI[];
  mealPlan: MealPlanDayUI[];
};

type OptimizeTripTabProps = {
  tripId: string;
};

type RawItineraryResponse = {
  id: string;
  tripId: string;
  createdByUserId: string;
  title: string;
  daysCount: number;
  startTimeMinutes: number;
  endTimeMinutes: number;
  transportMode: "WALKING" | "DRIVING" | "PUBLIC_TRANSPORT" | "MIXED";
  pace: string;
  constraintsJson?: {
    includeLunchBreak?: boolean;
    includeDinnerBreak?: boolean;
    maxPlacesPerDay?: number;
    accommodationPlan?: AccommodationPlanDayUI[];
  } | null;
  isActive: boolean;
  stops: Array<{
    id: string;
    itineraryId: string;
    tripPlaceId?: string | null;
    dayNumber: number;
    stopOrder: number;
    type: "PLACE" | "MEAL" | "HOTEL" | "BREAK";
    title: string;
    address?: string | null;
    latitude?: string | number | null;
    longitude?: string | number | null;
    startMinute: number;
    endMinute: number;
    travelMinutesFromPrevious?: number | null;
    notes?: string | null;
  }>;
};

function mapRawItineraryToDays(
  rawItinerary: RawItineraryResponse | null
): DayItineraryUI[] | null {
  if (!rawItinerary) {
    return null;
  }

  const groupedByDay = new Map<number, TripItineraryStopUI[]>();

  for (const stop of rawItinerary.stops || []) {
    const normalizedStop: TripItineraryStopUI = {
      id: stop.id,
      itineraryId: stop.itineraryId,
      tripPlaceId: stop.tripPlaceId,
      dayNumber: Number(stop.dayNumber),
      stopOrder: Number(stop.stopOrder),
      type: stop.type,
      title: stop.title,
      address: stop.address,
      latitude:
        stop.latitude === null || stop.latitude === undefined
          ? null
          : Number(stop.latitude),
      longitude:
        stop.longitude === null || stop.longitude === undefined
          ? null
          : Number(stop.longitude),
      startMinute: Number(stop.startMinute),
      endMinute: Number(stop.endMinute),
      travelMinutesFromPrevious:
        stop.travelMinutesFromPrevious === null ||
        stop.travelMinutesFromPrevious === undefined
          ? null
          : Number(stop.travelMinutesFromPrevious),
      notes: stop.notes,
    };

    const existingStops = groupedByDay.get(normalizedStop.dayNumber) || [];
    existingStops.push(normalizedStop);
    groupedByDay.set(normalizedStop.dayNumber, existingStops);
  }

  const days = Array.from(groupedByDay.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([dayNumber, stops]) => {
      const sortedStops = [...stops].sort((a, b) => a.stopOrder - b.stopOrder);

      const totalMinutes = sortedStops.reduce(
        (acc, stop) => acc + (stop.endMinute - stop.startMinute),
        0
      );

      const totalStops = sortedStops.filter((stop) => stop.type === "PLACE").length;

      return {
        dayNumber,
        stops: sortedStops,
        totalStops,
        totalHours: totalMinutes / 60,
      };
    });

  return days;
}

export default function OptimizeTripTab({ tripId }: OptimizeTripTabProps) {
  const [places, setPlaces] = useState<TripPlaceUI[]>([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [placesError, setPlacesError] = useState("");

  const [itinerary, setItinerary] = useState<DayItineraryUI[] | null>(null);
  const [itineraryTransportMode, setItineraryTransportMode] = useState<
    "WALKING" | "DRIVING" | "PUBLIC_TRANSPORT" | "MIXED" | null
  >(null);
  const [itineraryError, setItineraryError] = useState("");
  const [itineraryLoading, setItineraryLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [excludedPlaces, setExcludedPlaces] = useState<ExcludedPlaceUI[]>([]);
  const fetchPlaces = useCallback(async () => {
    try {
      setPlacesLoading(true);
      setPlacesError("");

      const response = await fetch(`/api/trips/${tripId}/places`, {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        setPlacesError(
          data.message || "Nu s-au putut încărca locurile pentru itinerariu."
        );
        setPlaces([]);
        return;
      }

      const normalizedPlaces: TripPlaceUI[] = (data.places || []).map(
        (place: any) => ({
          id: place.id,
          tripId: place.tripId,
          createdByUserId: place.createdByUserId,
          name: place.name,
          address: place.address,
          latitude: Number(place.latitude),
          longitude: Number(place.longitude),
          externalPlaceId: place.externalPlaceId,
          sourceProvider: place.sourceProvider,
          category: place.category,
          visitDurationMinutes: Number(place.visitDurationMinutes),
          priority: Number(place.priority),
          notes: place.notes,
          isPinned: Boolean(place.isPinned),
        })
      );

      setPlaces(normalizedPlaces);
    } catch (error) {
      console.log("Fetch places error:", error);
      setPlacesError("A apărut o eroare la încărcarea locurilor.");
      setPlaces([]);
    } finally {
      setPlacesLoading(false);
    }
  }, [tripId]);

  const fetchActiveItinerary = useCallback(async () => {
    try {
      setItineraryLoading(true);
      setItineraryError("");

      const response = await fetch(`/api/trips/${tripId}/itineraries/active`, {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        setItineraryError(
          data.message || "Nu s-a putut încărca itinerariul activ."
        );
        setItinerary(null);
        setItineraryTransportMode(null);
        setExcludedPlaces([]);
        return;
      }

      const mappedDays = mapRawItineraryToDays(data.itinerary || null);
      setItinerary(mappedDays);
      setItineraryTransportMode(data.itinerary?.transportMode || null);
    } catch (error) {
      console.log("Fetch active itinerary error:", error);
      setItineraryError("A apărut o eroare la încărcarea itinerariului.");
      setItinerary(null);
      setItineraryTransportMode(null);
      setExcludedPlaces([]);
    } finally {
      setItineraryLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    fetchPlaces();
    fetchActiveItinerary();
  }, [fetchPlaces, fetchActiveItinerary]);

  async function handleDeletePlace(placeId: string) {
    try {
      const response = await fetch(`/api/trips/${tripId}/places/${placeId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setPlacesError(data.message || "Nu s-a putut șterge locul.");
        return;
      }

      setPlaces((currentPlaces) =>
        currentPlaces.filter((place) => place.id !== placeId)
      );
    } catch (error) {
      console.log("Delete place error:", error);
      setPlacesError("A apărut o eroare la ștergerea locului.");
    }
  }

  async function handleGenerate(config: ItineraryConfigUI) {
    try {
      setIsGenerating(true);
      setItineraryError("");

      const response = await fetch(
        `/api/trips/${tripId}/itineraries/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(config),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setItineraryError(
          data.message || "Nu s-a putut genera itinerariul."
        );
        return;
      }

      const mappedDays = mapRawItineraryToDays(data.itinerary || null);
      setItinerary(mappedDays);
      setItineraryTransportMode(data.itinerary?.transportMode || null);
      setExcludedPlaces(data.excludedPlaces || []);
    } catch (error) {
      console.log("Generate itinerary error:", error);
      setItineraryError("A apărut o eroare la generarea itinerariului.");
    } finally {
      setIsGenerating(false);
    }
  }

  function handleDeleteStop(stopId: string) {
    if (!itinerary) {
      return;
    }

    const updatedDays = itinerary
      .map((day) => {
        const updatedStops = day.stops.filter((stop) => stop.id !== stopId);

        const totalMinutes = updatedStops.reduce(
          (acc, stop) => acc + (stop.endMinute - stop.startMinute),
          0
        );

        const totalStops = updatedStops.filter(
          (stop) => stop.type === "PLACE"
        ).length;

        return {
          ...day,
          stops: updatedStops,
          totalStops,
          totalHours: totalMinutes / 60,
        };
      })
      .filter((day) => day.stops.length > 0);

    setItinerary(updatedDays);
  }

  return (
    <div className="space-y-4">
      {itineraryError ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {itineraryError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)_360px]">
        <OptimizePlacesPanel
          tripId={tripId}
          places={places}
          onPlaceAdded={fetchPlaces}
          onDeletePlace={handleDeletePlace}
          loading={placesLoading}
          error={placesError}
        />

        <OptimizeMainPanel
          hasPlaces={places.length > 0}
          isGenerating={isGenerating || itineraryLoading}
          itinerary={itinerary}
          itineraryTransportMode={itineraryTransportMode}
          onDeleteStop={handleDeleteStop}
          excludedPlaces={excludedPlaces}
        />

        <ItineraryConfigPanel
          placesCount={places.length}
          places={places}
          onGenerate={handleGenerate}
          disabled={
            placesLoading ||
            isGenerating ||
            itineraryLoading ||
            places.length === 0
          }
        />
      </div>
    </div>
  );
}