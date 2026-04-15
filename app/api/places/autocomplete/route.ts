import { NextResponse } from "next/server";
import { getUserFromToken } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim();
    const sessionToken = searchParams.get("sessionToken")?.trim();

    if (!query || query.length < 2) {
      return NextResponse.json(
        {
          message: "Query must have at least 2 characters",
          suggestions: [],
        },
        { status: 200 }
      );
    }

    if (!process.env.GOOGLE_PLACES_API_KEY) {
      return NextResponse.json(
        { message: "Missing GOOGLE_PLACES_API_KEY" },
        { status: 500 }
      );
    }

    const response = await fetch(
      "https://places.googleapis.com/v1/places:autocomplete",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY,
        },
        body: JSON.stringify({
          input: query,
          sessionToken: sessionToken || undefined,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.log("Google autocomplete error:", data);

      return NextResponse.json(
        {
          message: "Google Places autocomplete failed",
          suggestions: [],
        },
        { status: 500 }
      );
    }

    const suggestions =
      data.suggestions
        ?.map((item: any) => {
          const prediction = item.placePrediction;

          if (!prediction) {
            return null;
          }

          return {
            placeId: prediction.placeId,
            text: prediction.text?.text || "",
            mainText: prediction.structuredFormat?.mainText?.text || "",
            secondaryText:
              prediction.structuredFormat?.secondaryText?.text || "",
          };
        })
        .filter(Boolean) || [];

    return NextResponse.json(
      {
        message: "Autocomplete fetched successfully",
        suggestions,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Autocomplete route error:", error);

    return NextResponse.json(
      { message: "Something went wrong", suggestions: [] },
      { status: 500 }
    );
  }
}