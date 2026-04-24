import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const caleFisier = path.join(
      process.cwd(),
      "Predictie",
      "Baza_De_Date_Preturi.csv"
    );
    console.log("CALE:", caleFisier);
    const continutFisier = fs.readFileSync(caleFisier, "utf-8");

    const linii = continutFisier
      .split("\n")
      .filter((linie) => linie.trim() !== "");

    const orase = linii
      .slice(1)
      .map((linie) => linie.split(",")[0].trim())
      .filter((oras) => oras !== "");

    return NextResponse.json({
      success: true,
      cities: orase,
    });
  } catch (error) {
    console.error("Eroare la citirea oraselor:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Nu s-a putut citi lista de orase",
      },
      { status: 500 }
    );
  }
}