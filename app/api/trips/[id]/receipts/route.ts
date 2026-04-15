import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

type AssignmentInput = {
  userId: string;
  assignedAmount: number;
};

type ReceiptItemInput = {
  name: string;
  quantity?: number | null;
  unitPrice?: number | null;
  lineTotal: number;
  positionIndex: number;
  assignments: AssignmentInput[];
};

type CreateReceiptBody = {
  title: string;
  merchantName?: string;
  receiptDate?: string;
  totalAmount: number;
  paidByUserId: string;
  rawText?: string;
  currencyRaw?: string;
  currencyCode?: string;
  currencySymbol?: string;
  items: ReceiptItemInput[];
};

function getTripIdFromRequest(req: Request) {
  const url = new URL(req.url);
  const parts = url.pathname.split("/");
  const tripId = parts[parts.length - 2];

  return tripId;
}

function roundToTwo(value: number) {
  return Math.round(value * 100) / 100;
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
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
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      select: {
        id: true,
        defaultCurrencyCode: true,
        defaultCurrencySymbol: true,
      },
    });

    if (!trip) {
      return NextResponse.json(
        { message: "Trip not found" },
        { status: 404 }
      );
    }

    const body = (await req.json()) as CreateReceiptBody;

    const {
      title,
      merchantName,
      receiptDate,
      totalAmount,
      paidByUserId,
      rawText,
      currencyRaw,
      currencyCode,
      currencySymbol,
      items,
    } = body;

    if (!title || !totalAmount || !paidByUserId || !items || items.length === 0) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 }
      );
    }

    const finalCurrencyCode = currencyCode || trip.defaultCurrencyCode || null;
    const finalCurrencySymbol =
      currencySymbol || trip.defaultCurrencySymbol || null;
    const finalCurrencyRaw = currencyRaw || null;

    const tripMembers = await prisma.tripMember.findMany({
      where: {
        tripId,
        isActive: true,
      },
      select: {
        userId: true,
      },
    });

    const tripMemberIds = tripMembers.map((member) => member.userId);

    if (!tripMemberIds.includes(paidByUserId)) {
      return NextResponse.json(
        { message: "Paid by user must be a member of the trip" },
        { status: 400 }
      );
    }

    for (const item of items) {
      if (!item.name || item.lineTotal == null || !item.assignments?.length) {
        return NextResponse.json(
          { message: "Each item must have name, lineTotal and assignments" },
          { status: 400 }
        );
      }

      const assignmentsTotal = roundToTwo(
        item.assignments.reduce(
          (sum, assignment) => sum + Number(assignment.assignedAmount),
          0
        )
      );

      const lineTotal = roundToTwo(Number(item.lineTotal));

      if (assignmentsTotal !== lineTotal) {
        return NextResponse.json(
          {
            message: `Assignments total must match line total for item "${item.name}"`,
          },
          { status: 400 }
        );
      }

      for (const assignment of item.assignments) {
        if (!tripMemberIds.includes(assignment.userId)) {
          return NextResponse.json(
            { message: "All assigned users must be members of the trip" },
            { status: 400 }
          );
        }
      }
    }

    const receipt = await prisma.receipt.create({
      data: {
        tripId,
        uploadedByUserId: user.userId,
        paidByUserId,
        title,
        merchantName: merchantName || null,
        receiptDate: receiptDate ? new Date(receiptDate) : null,
        totalAmount,
        currencyRaw: finalCurrencyRaw,
        currencyCode: finalCurrencyCode,
        currencySymbol: finalCurrencySymbol,
        rawText: rawText || null,
        ocrStatus: "CORRECTED",
      },
    });

    const userTotals = new Map<string, number>();

    for (const item of items) {
      const receiptItem = await prisma.receiptItem.create({
        data: {
          receiptId: receipt.id,
          name: item.name,
          quantity: item.quantity ?? null,
          unitPrice: item.unitPrice ?? null,
          lineTotal: item.lineTotal,
          positionIndex: item.positionIndex,
        },
      });

      for (const assignment of item.assignments) {
        await prisma.receiptItemAssignment.create({
          data: {
            receiptItemId: receiptItem.id,
            userId: assignment.userId,
            assignedAmount: assignment.assignedAmount,
          },
        });

        const currentTotal = userTotals.get(assignment.userId) || 0;
        userTotals.set(
          assignment.userId,
          roundToTwo(currentTotal + Number(assignment.assignedAmount))
        );
      }
    }

    for (const [debtorUserId, amount] of userTotals.entries()) {
      if (debtorUserId === paidByUserId) {
        continue;
      }

      await prisma.settlement.create({
        data: {
          tripId,
          receiptId: receipt.id,
          title,
          fromUserId: debtorUserId,
          toUserId: paidByUserId,
          amount,
          currencyCode: finalCurrencyCode,
          currencySymbol: finalCurrencySymbol,
          status: "PENDING",
        },
      });
    }

    return NextResponse.json(
      {
        message: "Receipt saved successfully",
        receiptId: receipt.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.log("Create receipt error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}