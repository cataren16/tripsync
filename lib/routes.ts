type RouteOptimizationPoint = {
  tripPlaceId: string;
  name: string;
  address?: string | null;
  latitude: number;
  longitude: number;
  visitDurationMinutes: number;
  notes?: string | null;
};

type OptimizeDayStopsParams = {
  points: RouteOptimizationPoint[];
  travelMode: "WALKING" | "DRIVING";
  origin?: RouteOptimizationPoint;
  destination?: RouteOptimizationPoint;
};

type OptimizeDayStopsResult = {
  orderedPoints: RouteOptimizationPoint[];
};

function mapTravelModeForRoutesApi(
  travelMode: "WALKING" | "DRIVING"
): "WALK" | "DRIVE" {
  return travelMode === "DRIVING" ? "DRIVE" : "WALK";
}

export async function optimizeDayStops({
  points,
  travelMode,
  origin,
  destination,
}: OptimizeDayStopsParams): Promise<OptimizeDayStopsResult> {
  if (!process.env.GOOGLE_PLACES_API_KEY) {
    throw new Error("Missing GOOGLE_PLACES_API_KEY");
  }

  if (points.length <= 1) {
    return {
      orderedPoints: points,
    };
  }

  let requestOrigin: RouteOptimizationPoint;
  let requestDestination: RouteOptimizationPoint;
  let intermediatePoints: RouteOptimizationPoint[];
  let rebuildMode: "WITH_FIXED_ORIGIN_DESTINATION" | "KEEP_FIRST_LAST";

  if (origin && destination) {
    requestOrigin = origin;
    requestDestination = destination;
    intermediatePoints = points;
    rebuildMode = "WITH_FIXED_ORIGIN_DESTINATION";
  } else {
    requestOrigin = points[0];
    requestDestination = points[points.length - 1];
    intermediatePoints = points.slice(1, -1);
    rebuildMode = "KEEP_FIRST_LAST";
  }

  if (intermediatePoints.length === 0) {
    return {
      orderedPoints: points,
    };
  }

  const response = await fetch(
    "https://routes.googleapis.com/directions/v2:computeRoutes",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask":
          "routes.optimizedIntermediateWaypointIndex,routes.distanceMeters,routes.duration",
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: {
              latitude: requestOrigin.latitude,
              longitude: requestOrigin.longitude,
            },
          },
        },
        destination: {
          location: {
            latLng: {
              latitude: requestDestination.latitude,
              longitude: requestDestination.longitude,
            },
          },
        },
        intermediates: intermediatePoints.map((point) => ({
          location: {
            latLng: {
              latitude: point.latitude,
              longitude: point.longitude,
            },
          },
        })),
        travelMode: mapTravelModeForRoutesApi(travelMode),
        optimizeWaypointOrder: true,
        polylineQuality: "HIGH_QUALITY",
        polylineEncoding: "ENCODED_POLYLINE",
        computeAlternativeRoutes: false,
        languageCode: "ro",
        units: "METRIC",
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.log("Optimize day stops error:", data);
    throw new Error(data?.error?.message || "Routes optimization failed");
  }

  const optimizedIndexes: number[] =
    data.routes?.[0]?.optimizedIntermediateWaypointIndex || [];

  if (optimizedIndexes.length === 0) {
    return {
      orderedPoints: points,
    };
  }

  const reorderedIntermediatePoints = optimizedIndexes.map(
    (index) => intermediatePoints[index]
  );

  if (rebuildMode === "WITH_FIXED_ORIGIN_DESTINATION") {
    return {
      orderedPoints: reorderedIntermediatePoints,
    };
  }

  return {
    orderedPoints: [
      requestOrigin,
      ...reorderedIntermediatePoints,
      requestDestination,
    ],
  };
}