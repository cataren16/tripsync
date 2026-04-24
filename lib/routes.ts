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

type SegmentDurationPoint = {
  latitude: number;
  longitude: number;
};

function mapTravelModeForRoutesApi(
  travelMode: "WALKING" | "DRIVING"
): "WALK" | "DRIVE" {
  return travelMode === "DRIVING" ? "DRIVE" : "WALK";
}

function parseGoogleDurationToMinutes(duration?: string | null) {
  if (!duration) {
    return null;
  }

  const normalized = duration.trim();

  if (!normalized.endsWith("s")) {
    return null;
  }

  const numericSeconds = Number(normalized.slice(0, -1));

  if (Number.isNaN(numericSeconds)) {
    return null;
  }

  return Math.max(1, Math.round(numericSeconds / 60));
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

  const optimizedIndexesRaw = data.routes?.[0]?.optimizedIntermediateWaypointIndex;

  if (!Array.isArray(optimizedIndexesRaw) || optimizedIndexesRaw.length === 0) {
    return {
      orderedPoints: points,
    };
  }

  const optimizedIndexes = optimizedIndexesRaw
    .map((value: unknown) => Number(value))
    .filter((value: number) => !Number.isNaN(value));

  const reorderedIntermediatePoints = optimizedIndexes
    .map((index: number) => intermediatePoints[index])
    .filter(
      (point: RouteOptimizationPoint | undefined): point is RouteOptimizationPoint =>
        Boolean(point)
    );

  if (reorderedIntermediatePoints.length !== intermediatePoints.length) {
    console.log("Optimize day stops fallback: invalid optimized indexes", {
      optimizedIndexes,
      intermediatePointsLength: intermediatePoints.length,
      reorderedIntermediatePointsLength: reorderedIntermediatePoints.length,
    });

    return {
      orderedPoints: points,
    };
  }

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

export async function getRealSegmentTravelMinutes(params: {
  orderedPoints: SegmentDurationPoint[];
  travelMode: "WALKING" | "DRIVING";
}): Promise<number[]> {
  const { orderedPoints, travelMode } = params;

  if (!process.env.GOOGLE_PLACES_API_KEY) {
    throw new Error("Missing GOOGLE_PLACES_API_KEY");
  }

  if (orderedPoints.length < 2) {
    return [];
  }

  const mode = mapTravelModeForRoutesApi(travelMode);
  const segmentDurations: number[] = [];

  for (let index = 0; index < orderedPoints.length - 1; index++) {
    const origin = orderedPoints[index];
    const destination = orderedPoints[index + 1];

    const response = await fetch(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY,
          "X-Goog-FieldMask": "routes.duration",
        },
        body: JSON.stringify({
          origin: {
            location: {
              latLng: {
                latitude: origin.latitude,
                longitude: origin.longitude,
              },
            },
          },
          destination: {
            location: {
              latLng: {
                latitude: destination.latitude,
                longitude: destination.longitude,
              },
            },
          },
          travelMode: mode,
          computeAlternativeRoutes: false,
          languageCode: "ro",
          units: "METRIC",
          ...(mode === "DRIVE"
            ? {
                routingPreference: "TRAFFIC_UNAWARE",
              }
            : {}),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.log("Segment duration error:", data);
      throw new Error(data?.error?.message || "Routes segment request failed");
    }

    const parsedMinutes = parseGoogleDurationToMinutes(
      data.routes?.[0]?.duration
    );

    if (parsedMinutes === null) {
      throw new Error("Missing segment duration from Routes API");
    }

    segmentDurations.push(parsedMinutes);
  }

  return segmentDurations;
}