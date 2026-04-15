"use client";

import { useEffect, useMemo, useState } from "react";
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

const markerIcons = [
  "http://maps.google.com/mapfiles/ms/icons/red-dot.png",
  "http://maps.google.com/mapfiles/ms/icons/blue-dot.png",
  "http://maps.google.com/mapfiles/ms/icons/green-dot.png",
  "http://maps.google.com/mapfiles/ms/icons/orange-dot.png",
  "http://maps.google.com/mapfiles/ms/icons/purple-dot.png",
  "http://maps.google.com/mapfiles/ms/icons/yellow-dot.png",
];

const routeColors = [
  "#ef4444",
  "#3b82f6",
  "#22c55e",
  "#f97316",
  "#a855f7",
  "#14b8a6",
];

type MapPoint = {
  lat: number;
  lng: number;
  stopId: string;
  stopOrder: number;
  title: string;
};

export default function ItineraryMapView({ day }: ItineraryMapViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: apiKey || "",
    libraries: ["geometry"],
  });

  const [routePath, setRoutePath] = useState<google.maps.LatLngLiteral[]>([]);

  const validStops = useMemo(() => {
    if (!day) {
      return [];
    }

    return day.stops
      .filter(
        (stop) =>
          typeof stop.latitude === "number" &&
          typeof stop.longitude === "number"
      )
      .map(
        (stop): MapPoint => ({
          lat: stop.latitude as number,
          lng: stop.longitude as number,
          stopId: stop.id,
          stopOrder: stop.stopOrder,
          title: stop.title,
        })
      );
  }, [day]);

  const center = useMemo(() => {
    if (validStops.length === 0) {
      return defaultCenter;
    }

    return {
      lat: validStops[0].lat,
      lng: validStops[0].lng,
    };
  }, [validStops]);

  const markerIcon = useMemo(() => {
    if (!day) {
      return undefined;
    }

    return {
      url: markerIcons[(day.dayNumber - 1) % markerIcons.length],
    };
  }, [day]);

  const routeColor = useMemo(() => {
    if (!day) {
      return "#ef4444";
    }

    return routeColors[(day.dayNumber - 1) % routeColors.length];
  }, [day]);

  useEffect(() => {
    async function buildRoute() {
      if (!isLoaded || !day || validStops.length < 2 || !window.google?.maps) {
        setRoutePath([]);
        return;
      }

      try {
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
            travelMode: "WALK",
          }),
        });

        const data = await response.json();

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
        console.log("Compute route fetch error:", error);
        setRoutePath([]);
      }
    }

    buildRoute();
  }, [isLoaded, day, validStops]);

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
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={13}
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
            strokeOpacity: 0.85,
            strokeWeight: 5,
          }}
        />
      ) : null}

      {validStops.map((stop) => (
        <Marker
          key={stop.stopId}
          position={{
            lat: stop.lat,
            lng: stop.lng,
          }}
          label={{
            text: String(stop.stopOrder),
            color: "#ffffff",
            fontWeight: "700",
          }}
          title={stop.title}
          icon={markerIcon}
        />
      ))}
    </GoogleMap>
  );
}