import { NextResponse } from "next/server";
import { getUserFromToken } from "@/lib/auth";

type RoutePoint = {
  lat: number;
  lng: number;
};

type ComputeRouteBody = {
  points?: RoutePoint[];
  travelMode?: "WALK" | "DRIVE" | "BICYCLE" | "TWO_WHEELER";
};

function normalizeTravelMode(
  value?: string
): "WALK" | "DRIVE" | "BICYCLE" | "TWO_WHEELER" {
  switch (value) {
    case "DRIVE":
      return "DRIVE";
    case "BICYCLE":
      return "BICYCLE";
    case "TWO_WHEELER":
      return "TWO_WHEELER";
    case "WALK":
    default:
      return "WALK";
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.GOOGLE_PLACES_API_KEY) {
      return NextResponse.json(
        { message: "Missing GOOGLE_PLACES_API_KEY" },
        { status: 500 }
      );
    }

    const body = (await req.json()) as ComputeRouteBody;
    const points = body.points || [];
    const travelMode = normalizeTravelMode(body.travelMode);

    if (points.length < 2) {
      return NextResponse.json(
        { message: "At least 2 points are required" },
        { status: 400 }
      );
    }

    const origin = points[0];
    const destination = points[points.length - 1];
    const intermediates = points.slice(1, -1).map((point) => ({
      location: {
        latLng: {
          latitude: point.lat,
          longitude: point.lng,
        },
      },
    }));

    const requestBody: any = {
      origin: {
        location: {
          latLng: {
            latitude: origin.lat,
            longitude: origin.lng,
          },
        },
      },
      destination: {
        location: {
          latLng: {
            latitude: destination.lat,
            longitude: destination.lng,
          },
        },
      },
      intermediates,
      travelMode,
      polylineQuality: "HIGH_QUALITY",
      polylineEncoding: "ENCODED_POLYLINE",
      computeAlternativeRoutes: false,
      languageCode: "ro",
      units: "METRIC",
    };

    if (travelMode === "DRIVE" || travelMode === "TWO_WHEELER") {
      requestBody.routingPreference = "TRAFFIC_UNAWARE";
    }

    const response = await fetch(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY,
          "X-Goog-FieldMask":
            "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
        },
        body: JSON.stringify(requestBody),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.log("Routes API compute error:", data);

      return NextResponse.json(
        {
          message: data?.error?.message || "Routes API request failed",
        },
        { status: 500 }
      );
    }

    const route = data.routes?.[0];

    if (!route?.polyline?.encodedPolyline) {
      return NextResponse.json(
        { message: "No route polyline returned" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "Route computed successfully",
        route: {
          distanceMeters: route.distanceMeters ?? null,
          duration: route.duration ?? null,
          encodedPolyline: route.polyline.encodedPolyline,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Compute route error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}