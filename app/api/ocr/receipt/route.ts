import { NextResponse } from "next/server";
import { analyzeReceiptFromBuffer } from "@/lib/ocr";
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

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { message: "Fișierul este obligatoriu." },
        { status: 400 }
      );
    }

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { message: "Sunt acceptate doar fișiere JPG sau PNG." },
        { status: 400 }
      );
    }

    const maxSizeInBytes = 5 * 1024 * 1024;

    if (file.size > maxSizeInBytes) {
      return NextResponse.json(
        { message: "Fișierul este prea mare. Maxim 5MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const receipt = await analyzeReceiptFromBuffer(buffer);

    return NextResponse.json(
      {
        message: "OCR completed successfully",
        receipt,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("OCR receipt error:", error);

    return NextResponse.json(
      { message: "Nu s-a putut procesa bonul." },
      { status: 500 }
    );
  }
}