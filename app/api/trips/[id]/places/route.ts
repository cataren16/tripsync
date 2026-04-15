import { NextResponse } from "next/server";
import { PlaceSourceProvider, TripPlaceCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

function normalizeCategory(category?: string): TripPlaceCategory {
  const normalized = category?.toUpperCase();

  switch (normalized) {
    case "ATTRACTION":
      return TripPlaceCategory.ATTRACTION;
    case "RESTAURANT":
      return TripPlaceCategory.RESTAURANT;
    case "CAFE":
      return TripPlaceCategory.CAFE;
    case "HOTEL":
      return TripPlaceCategory.HOTEL;
    case "VIEWPOINT":
      return TripPlaceCategory.VIEWPOINT;
    case "MUSEUM":
      return TripPlaceCategory.MUSEUM;
    case "PARK":
      return TripPlaceCategory.PARK;
    case "SHOP":
      return TripPlaceCategory.SHOP;
    default:
      return TripPlaceCategory.OTHER;
  }
}

function normalizeSourceProvider(
  sourceProvider?: string
): PlaceSourceProvider {
  const normalized = sourceProvider?.toUpperCase();

  switch (normalized) {
    case "MAPBOX":
      return PlaceSourceProvider.MAPBOX;
    case "GOOGLE":
      return PlaceSourceProvider.GOOGLE;
    case "MANUAL":
      return PlaceSourceProvider.MANUAL;
    default:
      return PlaceSourceProvider.MANUAL;
  }
}

function normalizePriority(priority: unknown) {
  const parsed = Number(priority);

  if (Number.isNaN(parsed)) {
    return 3;
  }

  if (parsed < 1) {
    return 1;
  }

  if (parsed > 5) {
    return 5;
  }

  return Math.round(parsed);
}

function normalizeVisitDurationMinutes(value: unknown) {
  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    return 60;
  }

  if (parsed < 15) {
    return 15;
  }

  if (parsed > 480) {
    return 480;
  }

  return Math.round(parsed);
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id: tripId } = await context.params;

    const membership = await prisma.tripMember.findFirst({
      where: {
        tripId,
        userId: user.userId,
        isActive: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { message: "You do not have access to this trip" },
        { status: 403 }
      );
    }

    const places = await prisma.tripPlace.findMany({
      where: {
        tripId,
      },
      orderBy: [
        { isPinned: "desc" },
        { priority: "desc" },
        { createdAt: "asc" },
      ],
    });

    return NextResponse.json(
      {
        message: "Places fetched successfully",
        places,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Get trip places error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id: tripId } = await context.params;

    const membership = await prisma.tripMember.findFirst({
      where: {
        tripId,
        userId: user.userId,
        isActive: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { message: "You do not have access to this trip" },
        { status: 403 }
      );
    }

    const body = await req.json();

    const name = body.name?.trim();
    const address = body.address?.trim() || null;
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    const externalPlaceId = body.externalPlaceId?.trim() || null;
    const sourceProvider = normalizeSourceProvider(body.sourceProvider);
    const category = normalizeCategory(body.category);
    const visitDurationMinutes = normalizeVisitDurationMinutes(
      body.visitDurationMinutes
    );
    const priority = normalizePriority(body.priority);
    const notes = body.notes?.trim() || null;
    const isPinned = Boolean(body.isPinned);

    if (!name) {
      return NextResponse.json(
        { message: "Place name is required" },
        { status: 400 }
      );
    }

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return NextResponse.json(
        { message: "Latitude and longitude are required" },
        { status: 400 }
      );
    }

    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      select: { id: true },
    });

    if (!trip) {
      return NextResponse.json({ message: "Trip not found" }, { status: 404 });
    }

    const place = await prisma.tripPlace.create({
      data: {
        tripId,
        createdByUserId: user.userId,
        name,
        address,
        latitude,
        longitude,
        externalPlaceId,
        sourceProvider,
        category,
        visitDurationMinutes,
        priority,
        notes,
        isPinned,
      },
    });

    return NextResponse.json(
      {
        message: "Place added successfully",
        place,
      },
      { status: 201 }
    );
  } catch (error) {
    console.log("Create trip place error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}