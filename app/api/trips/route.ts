import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

function generateInviteCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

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

    const title = body.title;
    const destinationName = body.destinationName;
    const destinationCountry = body.destinationCountry;
    const startDate = body.startDate;
    const endDate = body.endDate;
    const defaultCurrencyCode = body.defaultCurrencyCode;
    const defaultCurrencySymbol = body.defaultCurrencySymbol;

    if (
      !title ||
      !destinationName ||
      !destinationCountry ||
      !startDate ||
      !endDate ||
      !defaultCurrencyCode ||
      !defaultCurrencySymbol
    ) {
      return NextResponse.json(
        { message: "All fields are required" },
        { status: 400 }
      );
    }

    let inviteCode = generateInviteCode();

    let existingTrip = await prisma.trip.findUnique({
      where: { inviteCode: inviteCode },
    });

    while (existingTrip) {
      inviteCode = generateInviteCode();
      existingTrip = await prisma.trip.findUnique({
        where: { inviteCode: inviteCode },
      });
    }

    const newTrip = await prisma.trip.create({
      data: {
        title: title,
        destinationName: destinationName,
        destinationCountry: destinationCountry,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        inviteCode: inviteCode,
        defaultCurrencyCode: defaultCurrencyCode,
        defaultCurrencySymbol: defaultCurrencySymbol,
        members: {
          create: {
            userId: user.userId,
            role: "ADMIN",
          },
        },
      },
      include: {
        members: true,
      },
    });

    return NextResponse.json(
      {
        message: "Trip created successfully",
        trip: newTrip,
      },
      { status: 201 }
    );
  } catch (error) {
    console.log("Create trip error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const trips = await prisma.trip.findMany({
      where: {
        members: {
          some: {
            userId: user.userId,
            isActive: true,
          },
        },
      },
      include: {
        members: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(
      {
        message: "Trips fetched successfully",
        trips: trips,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Get trips error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}