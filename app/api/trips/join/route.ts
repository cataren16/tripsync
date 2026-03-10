import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const inviteCode = body.inviteCode;

    if (!inviteCode) {
      return NextResponse.json(
        { message: "Invite code is required" },
        { status: 400 }
      );
    }

    const trip = await prisma.trip.findUnique({
      where: {
        inviteCode: inviteCode,
      },
    });

    if (!trip) {
      return NextResponse.json(
        { message: "Trip not found" },
        { status: 404 }
      );
    }

    const existingMembership = await prisma.tripMember.findFirst({
      where: {
        tripId: trip.id,
        userId: user.userId,
      },
    });

    if (existingMembership) {
      return NextResponse.json(
        { message: "User is already in this trip" },
        { status: 409 }
      );
    }

    const newMembership = await prisma.tripMember.create({
      data: {
        tripId: trip.id,
        userId: user.userId,
        role: "MEMBER",
      },
    });

    return NextResponse.json(
      {
        message: "Joined trip successfully",
        trip: trip,
        membership: newMembership,
      },
      { status: 201 }
    );
  } catch (error) {
    console.log("Join trip error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}
