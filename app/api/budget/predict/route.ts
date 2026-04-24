import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      city,
      days,
      mealsPerDay,
      activitiesPerDay,
      transportUsage,
      extra,
      budgetType,
    } = body;

    if (!city || !days || !budgetType) {
      return NextResponse.json(
        {
          success: false,
          error: "Datele trimise sunt incomplete",
        },
        { status: 400 }
      );
    }

    const raspunsFlask = await fetch("http://127.0.0.1:5000/predict", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        city,
        days,
        meals_per_day: mealsPerDay,
        activities_per_day: activitiesPerDay,
        transport_usage: transportUsage,
        extra,
        budget_type: budgetType,
      }),
    });

    const dateFlask = await raspunsFlask.json();

    if (!raspunsFlask.ok) {
      return NextResponse.json(
        {
          success: false,
          fallback: dateFlask.fallback ?? false,
          error: dateFlask.error || "Eroare la serverul Flask",
        },
        { status: raspunsFlask.status }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Predictia a fost calculata cu succes",
      predictedTotalCost: dateFlask.predicted_total_cost,
      costuriBaza: dateFlask.costuri_baza,
    });
  } catch (error) {
    console.error("Eroare predictie buget:", error);

    return NextResponse.json(
      {
        success: false,
        error: "A aparut o eroare la predictie",
      },
      { status: 500 }
    );
  }
}