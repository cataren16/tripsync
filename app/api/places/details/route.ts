import { NextResponse } from "next/server";
import { getUserFromToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const placeId = body.placeId?.trim();
    const sessionToken = body.sessionToken?.trim();

    if (!placeId) {
      return NextResponse.json(
        { message: "placeId is required" },
        { status: 400 }
      );
    }

    if (!process.env.GOOGLE_PLACES_API_KEY) {
      return NextResponse.json(
        { message: "Missing GOOGLE_PLACES_API_KEY" },
        { status: 500 }
      );
    }

    const response = await fetch(
      `https://places.googleapis.com/v1/places/${placeId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY,
          "X-Goog-FieldMask":
            "id,displayName,formattedAddress,location,primaryType,types",
          ...(sessionToken
            ? {
                "X-Goog-Session-Token": sessionToken,
              }
            : {}),
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.log("Google place details error:", data);

      return NextResponse.json(
        { message: "Google Place Details failed" },
        { status: 500 }
      );
    }

    const place = {
      externalPlaceId: data.id,
      name: data.displayName?.text || "",
      address: data.formattedAddress || "",
      latitude: data.location?.latitude ?? null,
      longitude: data.location?.longitude ?? null,
      primaryType: data.primaryType || null,
      types: data.types || [],
    };

    return NextResponse.json(
      {
        message: "Place details fetched successfully",
        place,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Place details route error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}