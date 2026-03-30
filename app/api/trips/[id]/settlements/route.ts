import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

function getTripIdFromRequest(req: Request) {
  const url = new URL(req.url);
  const parts = url.pathname.split("/");
  const tripId = parts[parts.length - 2];

  return tripId;
}

export async function GET(req: Request) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const tripId = getTripIdFromRequest(req);

    if (!tripId) {
      return NextResponse.json(
        { message: "Trip id is required" },
        { status: 400 }
      );
    }

    const membership = await prisma.tripMember.findFirst({
      where: {
        tripId,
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

    const settlements = await prisma.settlement.findMany({
      where: {
        tripId,
      },
      include: {
        fromUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        toUser: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        receipt: {
          select: {
            id: true,
            title: true,
            merchantName: true,
            receiptDate: true,
            totalAmount: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(
      {
        message: "Settlements fetched successfully",
        settlements,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Get settlements error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}