import { NextResponse } from "next/server";
import {
  ItineraryPace,
  ItineraryStopType,
  ItineraryTransportMode,
  TripPlaceCategory,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { optimizeDayStops } from "@/lib/routes";

type AccommodationPlanDayInput = {
  dayNumber: number;
  startAccommodationPlaceId?: string | null;
  endAccommodationPlaceId?: string | null;
};

type GenerateItineraryBody = {
  title?: string;
  daysCount?: number;
  startTimeMinutes?: number;
  endTimeMinutes?: number;
  pace?: "RELAXED" | "BALANCED" | "INTENSIVE";
  transportMode?: "WALKING" | "DRIVING" | "PUBLIC_TRANSPORT" | "MIXED";
  includeLunchBreak?: boolean;
  includeDinnerBreak?: boolean;
  maxPlacesPerDay?: number;
  accommodationPlan?: AccommodationPlanDayInput[];
};

type DaySelectionPlace = {
  id: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  visitDurationMinutes: number;
  notes: string | null;
  isPinned: boolean;
  priority: number;
  createdAt: Date;
};

type NormalizedAccommodationPlanDay = {
  dayNumber: number;
  startAccommodationPlaceId: string | null;
  endAccommodationPlaceId: string | null;
};

function normalizeDaysCount(value: unknown) {
  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    return 1;
  }

  if (parsed < 1) {
    return 1;
  }

  if (parsed > 14) {
    return 14;
  }

  return Math.round(parsed);
}

function normalizeTimeMinutes(value: unknown, fallback: number) {
  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    return fallback;
  }

  if (parsed < 0) {
    return 0;
  }

  if (parsed > 24 * 60 - 1) {
    return 24 * 60 - 1;
  }

  return Math.round(parsed);
}

function normalizeMaxPlacesPerDay(value: unknown) {
  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    return 4;
  }

  if (parsed < 1) {
    return 1;
  }

  if (parsed > 10) {
    return 10;
  }

  return Math.round(parsed);
}

function normalizePace(value?: string): ItineraryPace {
  switch (value) {
    case "RELAXED":
      return ItineraryPace.RELAXED;
    case "INTENSIVE":
      return ItineraryPace.INTENSIVE;
    default:
      return ItineraryPace.BALANCED;
  }
}

function normalizeTransportMode(value?: string): ItineraryTransportMode {
  switch (value) {
    case "WALKING":
      return ItineraryTransportMode.WALKING;
    case "DRIVING":
      return ItineraryTransportMode.DRIVING;
    case "PUBLIC_TRANSPORT":
      return ItineraryTransportMode.PUBLIC_TRANSPORT;
    default:
      return ItineraryTransportMode.MIXED;
  }
}

function getTravelMinutesByTransport(mode: ItineraryTransportMode) {
  switch (mode) {
    case ItineraryTransportMode.WALKING:
      return {
        fromAccommodation: 20,
        betweenPlaces: 18,
        toAccommodation: 20,
      };
    case ItineraryTransportMode.DRIVING:
      return {
        fromAccommodation: 15,
        betweenPlaces: 12,
        toAccommodation: 15,
      };
    case ItineraryTransportMode.PUBLIC_TRANSPORT:
      return {
        fromAccommodation: 30,
        betweenPlaces: 25,
        toAccommodation: 30,
      };
    case ItineraryTransportMode.MIXED:
    default:
      return {
        fromAccommodation: 22,
        betweenPlaces: 18,
        toAccommodation: 22,
      };
  }
}

function getLunchDurationByPace(pace: ItineraryPace) {
  switch (pace) {
    case ItineraryPace.RELAXED:
      return 75;
    case ItineraryPace.INTENSIVE:
      return 45;
    case ItineraryPace.BALANCED:
    default:
      return 60;
  }
}

function getDinnerDurationByPace(pace: ItineraryPace) {
  switch (pace) {
    case ItineraryPace.RELAXED:
      return 90;
    case ItineraryPace.INTENSIVE:
      return 60;
    case ItineraryPace.BALANCED:
    default:
      return 75;
  }
}

function getPaceBufferMinutes(pace: ItineraryPace) {
  switch (pace) {
    case ItineraryPace.RELAXED:
      return 15;
    case ItineraryPace.INTENSIVE:
      return 0;
    case ItineraryPace.BALANCED:
    default:
      return 8;
  }
}

function getLunchWindowByPace(pace: ItineraryPace) {
  switch (pace) {
    case ItineraryPace.RELAXED:
      return {
        startMinute: 12 * 60 + 30,
        durationMinutes: 75,
      };
    case ItineraryPace.INTENSIVE:
      return {
        startMinute: 13 * 60,
        durationMinutes: 45,
      };
    case ItineraryPace.BALANCED:
    default:
      return {
        startMinute: 13 * 60,
        durationMinutes: 60,
      };
  }
}

function getDinnerWindowByPace(pace: ItineraryPace) {
  switch (pace) {
    case ItineraryPace.RELAXED:
      return {
        startMinute: 19 * 60,
        durationMinutes: 90,
      };
    case ItineraryPace.INTENSIVE:
      return {
        startMinute: 19 * 60 + 30,
        durationMinutes: 60,
      };
    case ItineraryPace.BALANCED:
    default:
      return {
        startMinute: 19 * 60,
        durationMinutes: 75,
      };
  }
}

function sortPlacesForSelection(places: DaySelectionPlace[]) {
  return [...places].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }

    if (a.priority !== b.priority) {
      return b.priority - a.priority;
    }

    return a.createdAt.getTime() - b.createdAt.getTime();
  });
}

function estimatePlaceConsumptionMinutes(params: {
  place: DaySelectionPlace;
  isFirstPlaceOfDay: boolean;
  transportMode: ItineraryTransportMode;
  pace: ItineraryPace;
  hasStartAccommodation: boolean;
}) {
  const { place, isFirstPlaceOfDay, transportMode, pace, hasStartAccommodation } =
    params;
  const travelTimes = getTravelMinutesByTransport(transportMode);
  const paceBufferMinutes = getPaceBufferMinutes(pace);

  const inboundTravelMinutes =
    isFirstPlaceOfDay && hasStartAccommodation
      ? travelTimes.fromAccommodation
      : travelTimes.betweenPlaces;

  return (
    inboundTravelMinutes +
    place.visitDurationMinutes +
    travelTimes.betweenPlaces +
    paceBufferMinutes
  );
}

function normalizeAccommodationPlan(
  rawPlan: AccommodationPlanDayInput[] | undefined,
  daysCount: number
): NormalizedAccommodationPlanDay[] {
  const safePlan = Array.isArray(rawPlan) ? rawPlan : [];

  return Array.from({ length: daysCount }, (_, index) => {
    const dayNumber = index + 1;
    const existingDay = safePlan.find((day) => Number(day.dayNumber) === dayNumber);

    return {
      dayNumber,
      startAccommodationPlaceId:
        existingDay?.startAccommodationPlaceId?.trim() || null,
      endAccommodationPlaceId:
        existingDay?.endAccommodationPlaceId?.trim() || null,
    };
  });
}

function buildDayPlaceBuckets(params: {
  sortedPlaces: DaySelectionPlace[];
  daysCount: number;
  maxPlacesPerDay: number;
  startTimeMinutes: number;
  endTimeMinutes: number;
  pace: ItineraryPace;
  transportMode: ItineraryTransportMode;
  includeLunchBreak: boolean;
  includeDinnerBreak: boolean;
  accommodationPlan: NormalizedAccommodationPlanDay[];
}) {
  const {
    sortedPlaces,
    daysCount,
    maxPlacesPerDay,
    startTimeMinutes,
    endTimeMinutes,
    pace,
    transportMode,
    includeLunchBreak,
    includeDinnerBreak,
    accommodationPlan,
  } = params;

  const availableMinutesBase = endTimeMinutes - startTimeMinutes;
  const lunchMinutes = includeLunchBreak ? getLunchDurationByPace(pace) : 0;
  const dinnerMinutes = includeDinnerBreak ? getDinnerDurationByPace(pace) : 0;
  const travelTimes = getTravelMinutesByTransport(transportMode);

  const days: DaySelectionPlace[][] = Array.from({ length: daysCount }, () => []);
  const usedMinutesPerDay = Array.from({ length: daysCount }, () => 0);

  const remainingPlaces = [...sortedPlaces];

  while (remainingPlaces.length > 0) {
    const place = remainingPlaces.shift() as DaySelectionPlace;
    let placed = false;

    for (let dayIndex = 0; dayIndex < daysCount; dayIndex++) {
      const currentDay = days[dayIndex];
      const dayConfig = accommodationPlan[dayIndex];

      if (currentDay.length >= maxPlacesPerDay) {
        continue;
      }

      const accommodationReserveMinutes =
        (dayConfig?.startAccommodationPlaceId ? travelTimes.fromAccommodation : 0) +
        (dayConfig?.endAccommodationPlaceId ? travelTimes.toAccommodation : 0);

      const effectiveAvailableMinutes =
        availableMinutesBase -
        lunchMinutes -
        dinnerMinutes -
        accommodationReserveMinutes;

      const estimatedConsumption = estimatePlaceConsumptionMinutes({
        place,
        isFirstPlaceOfDay: currentDay.length === 0,
        transportMode,
        pace,
        hasStartAccommodation: Boolean(dayConfig?.startAccommodationPlaceId),
      });

      if (
        usedMinutesPerDay[dayIndex] + estimatedConsumption <=
        effectiveAvailableMinutes
      ) {
        currentDay.push(place);
        usedMinutesPerDay[dayIndex] += estimatedConsumption;
        placed = true;
        break;
      }
    }

    if (!placed) {
      // momentan locul rămâne neplanificat
    }
  }

  return days;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUserFromToken();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id: tripId } = await context.params;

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

    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      select: {
        id: true,
        title: true,
      },
    });

    if (!trip) {
      return NextResponse.json({ message: "Trip not found" }, { status: 404 });
    }

    const body = (await req.json()) as GenerateItineraryBody;

    const title = body.title?.trim() || "Plan principal";
    const daysCount = normalizeDaysCount(body.daysCount);
    const startTimeMinutes = normalizeTimeMinutes(body.startTimeMinutes, 9 * 60);
    const endTimeMinutes = normalizeTimeMinutes(body.endTimeMinutes, 20 * 60);
    const maxPlacesPerDay = normalizeMaxPlacesPerDay(body.maxPlacesPerDay);
    const pace = normalizePace(body.pace);
    const transportMode = normalizeTransportMode(body.transportMode);

    const includeLunchBreak = Boolean(body.includeLunchBreak);
    const includeDinnerBreak = Boolean(body.includeDinnerBreak);

    if (endTimeMinutes <= startTimeMinutes) {
      return NextResponse.json(
        { message: "End time must be after start time" },
        { status: 400 }
      );
    }

    const tripPlaces = await prisma.tripPlace.findMany({
      where: {
        tripId,
      },
      orderBy: [
        { isPinned: "desc" },
        { priority: "desc" },
        { createdAt: "asc" },
      ],
    });

    if (tripPlaces.length === 0) {
      return NextResponse.json(
        { message: "Add at least one place before generating an itinerary" },
        { status: 400 }
      );
    }

    const hotelPlaces = tripPlaces.filter(
      (place) => place.category === TripPlaceCategory.HOTEL
    );

    const hotelMap = new Map(hotelPlaces.map((hotel) => [hotel.id, hotel]));

    const accommodationPlan = normalizeAccommodationPlan(
      body.accommodationPlan,
      daysCount
    );

    for (const dayPlan of accommodationPlan) {
      if (
        dayPlan.startAccommodationPlaceId &&
        !hotelMap.has(dayPlan.startAccommodationPlaceId)
      ) {
        return NextResponse.json(
          {
            message: `Invalid start accommodation for day ${dayPlan.dayNumber}`,
          },
          { status: 400 }
        );
      }

      if (
        dayPlan.endAccommodationPlaceId &&
        !hotelMap.has(dayPlan.endAccommodationPlaceId)
      ) {
        return NextResponse.json(
          {
            message: `Invalid end accommodation for day ${dayPlan.dayNumber}`,
          },
          { status: 400 }
        );
      }
    }

    const candidatePlaces: DaySelectionPlace[] = tripPlaces
      .filter((place) => place.category !== TripPlaceCategory.HOTEL)
      .map((place) => ({
        id: place.id,
        name: place.name,
        address: place.address,
        latitude: Number(place.latitude),
        longitude: Number(place.longitude),
        visitDurationMinutes: Number(place.visitDurationMinutes),
        notes: place.notes,
        isPinned: Boolean(place.isPinned),
        priority: Number(place.priority),
        createdAt: place.createdAt,
      }));

    if (candidatePlaces.length === 0) {
      return NextResponse.json(
        {
          message:
            "You need at least one non-hotel place to generate an itinerary",
        },
        { status: 400 }
      );
    }

    const sortedPlaces = sortPlacesForSelection(candidatePlaces);

    const selectedPlacesByDay = buildDayPlaceBuckets({
      sortedPlaces,
      daysCount,
      maxPlacesPerDay,
      startTimeMinutes,
      endTimeMinutes,
      pace,
      transportMode,
      includeLunchBreak,
      includeDinnerBreak,
      accommodationPlan,
    });

    const optimizedPlacesByDay: DaySelectionPlace[][] = [];

    for (let dayIndex = 0; dayIndex < selectedPlacesByDay.length; dayIndex++) {
      const dayPlaces = selectedPlacesByDay[dayIndex];
      const dayConfig = accommodationPlan[dayIndex];

      if (dayPlaces.length <= 1) {
        optimizedPlacesByDay.push(dayPlaces);
        continue;
      }

      if (
        transportMode === ItineraryTransportMode.WALKING ||
        transportMode === ItineraryTransportMode.DRIVING
      ) {
        try {
          const startAccommodation =
            dayConfig.startAccommodationPlaceId
              ? hotelMap.get(dayConfig.startAccommodationPlaceId)
              : null;

          const endAccommodation =
            dayConfig.endAccommodationPlaceId
              ? hotelMap.get(dayConfig.endAccommodationPlaceId)
              : null;

          const optimizedResult = await optimizeDayStops({
            points: dayPlaces.map((place) => ({
              tripPlaceId: place.id,
              name: place.name,
              address: place.address,
              latitude: place.latitude,
              longitude: place.longitude,
              visitDurationMinutes: place.visitDurationMinutes,
              notes: place.notes,
            })),
            travelMode:
              transportMode === ItineraryTransportMode.DRIVING
                ? "DRIVING"
                : "WALKING",
            origin: startAccommodation
              ? {
                  tripPlaceId: startAccommodation.id,
                  name: startAccommodation.name,
                  address: startAccommodation.address,
                  latitude: Number(startAccommodation.latitude),
                  longitude: Number(startAccommodation.longitude),
                  visitDurationMinutes: 0,
                  notes: startAccommodation.notes,
                }
              : undefined,
            destination: endAccommodation
              ? {
                  tripPlaceId: endAccommodation.id,
                  name: endAccommodation.name,
                  address: endAccommodation.address,
                  latitude: Number(endAccommodation.latitude),
                  longitude: Number(endAccommodation.longitude),
                  visitDurationMinutes: 0,
                  notes: endAccommodation.notes,
                }
              : undefined,
          });

          const reorderedDayPlaces = optimizedResult.orderedPoints
            .map((optimizedPoint) =>
              dayPlaces.find((place) => place.id === optimizedPoint.tripPlaceId)
            )
            .filter(Boolean) as DaySelectionPlace[];

          optimizedPlacesByDay.push(reorderedDayPlaces);
        } catch (error) {
          console.log("Day optimization fallback:", error);
          optimizedPlacesByDay.push(dayPlaces);
        }
      } else {
        optimizedPlacesByDay.push(dayPlaces);
      }
    }

    const travelTimes = getTravelMinutesByTransport(transportMode);
    const lunchWindow = getLunchWindowByPace(pace);
    const dinnerWindow = getDinnerWindowByPace(pace);

    await prisma.tripItinerary.updateMany({
      where: {
        tripId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    const constraintsJson = {
      includeLunchBreak,
      includeDinnerBreak,
      maxPlacesPerDay,
      accommodationPlan,
    };

    const createdItinerary = await prisma.tripItinerary.create({
      data: {
        tripId,
        createdByUserId: user.userId,
        title,
        daysCount,
        startTimeMinutes,
        endTimeMinutes,
        transportMode,
        pace,
        constraintsJson,
        isActive: true,
      },
    });

    const stopCreateData: {
      itineraryId: string;
      tripPlaceId?: string;
      dayNumber: number;
      stopOrder: number;
      type: ItineraryStopType;
      title: string;
      address?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      startMinute: number;
      endMinute: number;
      travelMinutesFromPrevious?: number | null;
      notes?: string | null;
    }[] = [];

    for (let dayIndex = 0; dayIndex < optimizedPlacesByDay.length; dayIndex++) {
      const dayNumber = dayIndex + 1;
      const dayPlaces = optimizedPlacesByDay[dayIndex];
      const dayConfig = accommodationPlan[dayIndex];

      if (dayPlaces.length === 0) {
        continue;
      }

      const startAccommodation =
        dayConfig.startAccommodationPlaceId
          ? hotelMap.get(dayConfig.startAccommodationPlaceId)
          : null;

      const endAccommodation =
        dayConfig.endAccommodationPlaceId
          ? hotelMap.get(dayConfig.endAccommodationPlaceId)
          : null;

      let currentMinute = startTimeMinutes;
      let stopOrder = 1;
      let lunchInserted = false;
      let dinnerInserted = false;

      if (startAccommodation) {
        stopCreateData.push({
          itineraryId: createdItinerary.id,
          tripPlaceId: startAccommodation.id,
          dayNumber,
          stopOrder,
          type: ItineraryStopType.HOTEL,
          title: `Start from ${startAccommodation.name}`,
          address: startAccommodation.address,
          latitude: Number(startAccommodation.latitude),
          longitude: Number(startAccommodation.longitude),
          startMinute: currentMinute,
          endMinute: currentMinute,
          travelMinutesFromPrevious: null,
          notes: null,
        });

        stopOrder += 1;
        currentMinute += travelTimes.fromAccommodation;
      }

      for (const place of dayPlaces) {
        if (
          includeLunchBreak &&
          !lunchInserted &&
          currentMinute >= lunchWindow.startMinute
        ) {
          stopCreateData.push({
            itineraryId: createdItinerary.id,
            dayNumber,
            stopOrder,
            type: ItineraryStopType.MEAL,
            title: "Lunch break",
            address: null,
            latitude: null,
            longitude: null,
            startMinute: currentMinute,
            endMinute: currentMinute + lunchWindow.durationMinutes,
            travelMinutesFromPrevious: 0,
            notes: null,
          });

          stopOrder += 1;
          currentMinute += lunchWindow.durationMinutes;
          lunchInserted = true;
        }

        stopCreateData.push({
          itineraryId: createdItinerary.id,
          tripPlaceId: place.id,
          dayNumber,
          stopOrder,
          type: ItineraryStopType.PLACE,
          title: place.name,
          address: place.address,
          latitude: place.latitude,
          longitude: place.longitude,
          startMinute: currentMinute,
          endMinute: currentMinute + place.visitDurationMinutes,
          travelMinutesFromPrevious:
            stopOrder === 1
              ? null
              : startAccommodation && stopOrder === 2
                ? travelTimes.fromAccommodation
                : travelTimes.betweenPlaces,
          notes: place.notes,
        });

        stopOrder += 1;
        currentMinute += place.visitDurationMinutes;

        if (
          includeDinnerBreak &&
          !dinnerInserted &&
          currentMinute >= dinnerWindow.startMinute
        ) {
          stopCreateData.push({
            itineraryId: createdItinerary.id,
            dayNumber,
            stopOrder,
            type: ItineraryStopType.MEAL,
            title: "Dinner break",
            address: null,
            latitude: null,
            longitude: null,
            startMinute: currentMinute,
            endMinute: currentMinute + dinnerWindow.durationMinutes,
            travelMinutesFromPrevious: 0,
            notes: null,
          });

          stopOrder += 1;
          currentMinute += dinnerWindow.durationMinutes;
          dinnerInserted = true;
        } else {
          currentMinute += travelTimes.betweenPlaces;
        }
      }

      if (endAccommodation) {
        stopCreateData.push({
          itineraryId: createdItinerary.id,
          tripPlaceId: endAccommodation.id,
          dayNumber,
          stopOrder,
          type: ItineraryStopType.HOTEL,
          title: `Arrive at ${endAccommodation.name}`,
          address: endAccommodation.address,
          latitude: Number(endAccommodation.latitude),
          longitude: Number(endAccommodation.longitude),
          startMinute: Math.min(currentMinute, endTimeMinutes),
          endMinute: Math.min(currentMinute, endTimeMinutes),
          travelMinutesFromPrevious: travelTimes.toAccommodation,
          notes: null,
        });
      }
    }

    if (stopCreateData.length === 0) {
      return NextResponse.json(
        {
          message:
            "No places fit within the selected time and itinerary constraints",
        },
        { status: 400 }
      );
    }

    await prisma.tripItineraryStop.createMany({
      data: stopCreateData,
    });

    const itineraryWithStops = await prisma.tripItinerary.findUnique({
      where: {
        id: createdItinerary.id,
      },
      include: {
        stops: {
          orderBy: [{ dayNumber: "asc" }, { stopOrder: "asc" }],
        },
      },
    });

    return NextResponse.json(
      {
        message: "Itinerary generated successfully",
        itinerary: itineraryWithStops,
      },
      { status: 201 }
    );
  } catch (error) {
    console.log("Generate itinerary error:", error);

    return NextResponse.json(
      { message: "Something went wrong" },
      { status: 500 }
    );
  }
}