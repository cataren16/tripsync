import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string; placeId: string }> }
) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id: tripId, placeId } = await context.params;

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

    const place = await prisma.tripPlace.findFirst({
      where: {
        id: placeId,
        tripId,
      },
      select: {
        id: true,
      },
    });

    if (!place) {
      return NextResponse.json({ message: "Place not found" }, { status: 404 });
    }

    await prisma.tripPlace.delete({
      where: {
        id: placeId,
      },
    });

    return NextResponse.json(
      { message: "Place deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.log("Delete trip place error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}