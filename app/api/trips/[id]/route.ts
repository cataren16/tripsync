import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const url = new URL(req.url);
    const parts = url.pathname.split("/");
    const tripId = parts[parts.length - 1];

    if (!tripId) {
      return NextResponse.json(
        { message: "Trip id is required" },
        { status: 400 }
      );
    }

    const membership = await prisma.tripMember.findFirst({
      where: {
        tripId: tripId,
        userId: user.userId,
        isActive: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const trip = await prisma.trip.findUnique({
      where: {
        id: tripId,
      },
      include: {
        members: true,
      },
    });

    if (!trip) {
      return NextResponse.json(
        { message: "Trip not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "Trip fetched successfully",
        trip: trip,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Get trip by id error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}