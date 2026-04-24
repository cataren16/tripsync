"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  GoogleMap,
  Marker,
  Polyline,
  useJsApiLoader,
} from "@react-google-maps/api";
import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

type ItineraryMapViewProps = {
  day: DayItineraryUI | null;
  itineraryTransportMode:
    | "WALKING"
    | "DRIVING"
    | "PUBLIC_TRANSPORT"
    | "MIXED"
    | null;
};

const containerStyle = {
  width: "100%",
  height: "520px",
};

const defaultCenter = {
  lat: 45.9432,
  lng: 24.9668,
};

const markerIconUrl = "http://maps.google.com/mapfiles/ms/icons/red-dot.png";
const routeColor = "#f97316";

type MapPoint = {
  lat: number;
  lng: number;
  displayLat: number;
  displayLng: number;
  stopId: string;
  stopOrder: number;
  title: string;
};

function mapItineraryTransportModeToRouteMode(
  mode: ItineraryMapViewProps["itineraryTransportMode"]
): "WALK" | "DRIVE" {
  switch (mode) {
    case "DRIVING":
      return "DRIVE";
    case "WALKING":
    case "PUBLIC_TRANSPORT":
    case "MIXED":
    default:
      return "WALK";
  }
}

function buildDisplayStops(day: DayItineraryUI | null): MapPoint[] {
  if (!day) {
    return [];
  }

  const coordinateUsage = new Map<string, number>();

  return day.stops
    .filter(
      (stop) =>
        typeof stop.latitude === "number" &&
        typeof stop.longitude === "number"
    )
    .map((stop) => {
      const lat = stop.latitude as number;
      const lng = stop.longitude as number;
      const key = `${lat.toFixed(6)}_${lng.toFixed(6)}`;

      const usageCount = coordinateUsage.get(key) || 0;
      coordinateUsage.set(key, usageCount + 1);

      const offsetStep = 0.00018;
      const displayLat = lat + usageCount * offsetStep;
      const displayLng = lng + usageCount * offsetStep;

      return {
        lat,
        lng,
        displayLat,
        displayLng,
        stopId: stop.id,
        stopOrder: stop.stopOrder,
        title: stop.title,
      };
    });
}

export default function ItineraryMapView({
  day,
  itineraryTransportMode,
}: ItineraryMapViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapRef = useRef<google.maps.Map | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: apiKey || "",
    libraries: ["geometry"],
  });

  const [routePath, setRoutePath] = useState<google.maps.LatLngLiteral[]>([]);
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  const validStops = useMemo(() => buildDisplayStops(day), [day]);

  const center = useMemo(() => {
    if (validStops.length === 0) {
      return defaultCenter;
    }

    return {
      lat: validStops[0].displayLat,
      lng: validStops[0].displayLng,
    };
  }, [validStops]);

  useEffect(() => {
    setRoutePath([]);
  }, [day?.dayNumber]);

  useEffect(() => {
    if (!isLoaded || !window.google?.maps || !mapRef.current) {
      return;
    }

    if (validStops.length === 0) {
      mapRef.current.setCenter(defaultCenter);
      mapRef.current.setZoom(6);
      return;
    }

    const bounds = new google.maps.LatLngBounds();

    validStops.forEach((stop) => {
      bounds.extend({ lat: stop.displayLat, lng: stop.displayLng });
    });

    mapRef.current.fitBounds(bounds, 60);
  }, [isLoaded, validStops, day?.dayNumber]);

  useEffect(() => {
    let isCancelled = false;

    async function buildRoute() {
      if (!isLoaded || !day || validStops.length < 2 || !window.google?.maps) {
        setRoutePath([]);
        return;
      }

      try {
        setIsRouteLoading(true);
        setRoutePath([]);

        const response = await fetch("/api/routes/compute", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            points: validStops.map((stop) => ({
              lat: stop.lat,
              lng: stop.lng,
            })),
            travelMode: mapItineraryTransportModeToRouteMode(
              itineraryTransportMode
            ),
          }),
        });

        const data = await response.json();

        if (isCancelled) {
          return;
        }

        if (!response.ok || !data.route?.encodedPolyline) {
          console.log("Route API frontend error:", data);
          setRoutePath([]);
          return;
        }

        const decodedPath = google.maps.geometry.encoding.decodePath(
          data.route.encodedPolyline
        );

        const normalizedPath = decodedPath.map((point) => ({
          lat: point.lat(),
          lng: point.lng(),
        }));

        setRoutePath(normalizedPath);
      } catch (error) {
        if (!isCancelled) {
          console.log("Compute route fetch error:", error);
          setRoutePath([]);
        }
      } finally {
        if (!isCancelled) {
          setIsRouteLoading(false);
        }
      }
    }

    buildRoute();

    return () => {
      isCancelled = true;
    };
  }, [isLoaded, day, validStops, itineraryTransportMode]);

  if (!apiKey) {
    return (
      <div className="flex h-[520px] items-center justify-center rounded-3xl border border-red-100 bg-red-50 px-6 text-center text-sm text-red-600">
        Lipsește NEXT_PUBLIC_GOOGLE_MAPS_API_KEY din fișierul .env
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex h-[520px] items-center justify-center rounded-3xl border border-red-100 bg-red-50 px-6 text-center text-sm text-red-600">
        A apărut o eroare la încărcarea Google Maps.
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex h-[520px] items-center justify-center rounded-3xl border border-slate-100 bg-slate-50 px-6 text-center text-sm text-slate-500">
        Se încarcă harta...
      </div>
    );
  }

  if (!day || validStops.length === 0) {
    return (
      <div className="flex h-[520px] items-center justify-center rounded-3xl border border-slate-100 bg-slate-50 px-6 text-center text-sm text-slate-500">
        Nu există stopuri cu coordonate pentru această zi.
      </div>
    );
  }

  return (
    <div className="relative">
      <GoogleMap
        key={day.dayNumber}
        mapContainerStyle={containerStyle}
        center={center}
        zoom={13}
        onLoad={(map) => {
          mapRef.current = map;
        }}
        onUnmount={() => {
          mapRef.current = null;
        }}
        options={{
          fullscreenControl: false,
          streetViewControl: false,
          mapTypeControl: false,
        }}
      >
        {routePath.length > 0 ? (
          <Polyline
            path={routePath}
            options={{
              strokeColor: routeColor,
              strokeOpacity: 0.9,
              strokeWeight: 5,
            }}
          />
        ) : null}

        {validStops.map((stop) => (
          <Marker
            key={`${day.dayNumber}-${stop.stopId}`}
            position={{
              lat: stop.displayLat,
              lng: stop.displayLng,
            }}
            label={{
              text: String(stop.stopOrder),
              color: "#ffffff",
              fontWeight: "700",
            }}
            title={stop.title}
            icon={{
              url: markerIconUrl,
            }}
            zIndex={1000 - stop.stopOrder}
          />
        ))}
      </GoogleMap>

      {isRouteLoading ? (
        <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
          Se calculează traseul...
        </div>
      ) : null}
    </div>
  );
}