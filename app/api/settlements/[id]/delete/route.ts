import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const settlement = await prisma.settlement.findUnique({
      where: { id },
    });

    if (!settlement) {
      return NextResponse.json(
        { message: "Settlement not found" },
        { status: 404 }
      );
    }

    if (settlement.toUserId !== user.userId) {
      return NextResponse.json(
        {
          message:
            "Doar persoana care trebuie să primească banii poate șterge această cerere.",
        },
        { status: 403 }
      );
    }

    if (settlement.status === "COMPLETED") {
      return NextResponse.json(
        {
          message: "O cerere confirmată nu mai poate fi ștearsă.",
        },
        { status: 400 }
      );
    }

    await prisma.settlement.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Settlement deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete settlement error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}