import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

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

    const activeItinerary = await prisma.tripItinerary.findFirst({
      where: {
        tripId,
        isActive: true,
      },
      include: {
        stops: {
          orderBy: [{ dayNumber: "asc" }, { stopOrder: "asc" }],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!activeItinerary) {
      return NextResponse.json(
        {
          message: "No active itinerary found",
          itinerary: null,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        message: "Active itinerary fetched successfully",
        itinerary: activeItinerary,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Get active itinerary error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}