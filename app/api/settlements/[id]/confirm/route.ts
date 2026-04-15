import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

function getSettlementIdFromRequest(req: Request) {
  const url = new URL(req.url);
  const parts = url.pathname.split("/");
  const settlementId = parts[parts.length - 2];

  return settlementId;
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

    const settlementId = getSettlementIdFromRequest(req);

    if (!settlementId) {
      return NextResponse.json(
        { message: "Settlement id is required" },
        { status: 400 }
      );
    }

    const settlement = await prisma.settlement.findUnique({
      where: {
        id: settlementId,
      },
    });

    if (!settlement) {
      return NextResponse.json(
        { message: "Settlement not found" },
        { status: 404 }
      );
    }

    if (settlement.toUserId !== user.userId) {
      return NextResponse.json(
        { message: "Only the receiver can confirm this payment" },
        { status: 403 }
      );
    }

    if (settlement.status === "COMPLETED") {
      return NextResponse.json(
        { message: "Settlement is already completed" },
        { status: 400 }
      );
    }

    const updatedSettlement = await prisma.settlement.update({
      where: {
        id: settlementId,
      },
      data: {
        status: "COMPLETED",
        confirmedAt: new Date(),
      },
    });

    return NextResponse.json(
      {
        message: "Settlement confirmed successfully",
        settlement: updatedSettlement,
      },
      { status: 200 }
    );
  } catch (error) {
    console.log("Confirm settlement error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}