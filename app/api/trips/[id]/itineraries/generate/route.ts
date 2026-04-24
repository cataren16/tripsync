import { NextResponse } from "next/server";
import {
  ItineraryPace,
  ItineraryStopType,
  ItineraryTransportMode,
  TripPlaceCategory,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { getRealSegmentTravelMinutes, optimizeDayStops } from "@/lib/routes";

type AccommodationPlanDayInput = {
  dayNumber: number;
  startAccommodationPlaceId?: string | null;
  endAccommodationPlaceId?: string | null;
};

type MealPlanDayInput = {
  dayNumber: number;
  lunchPlaceId?: string | null;
  dinnerPlaceId?: string | null;
};

type GenerateItineraryBody = {
  title?: string;
  daysCount?: number;
  startTimeMinutes?: number;
  endTimeMinutes?: number;
  pace?: "RELAXED" | "BALANCED" | "INTENSIVE";
  transportMode?: "WALKING" | "DRIVING" | "PUBLIC_TRANSPORT" | "MIXED";
  maxPlacesPerDay?: number;
  accommodationPlan?: AccommodationPlanDayInput[];
  mealPlan?: MealPlanDayInput[];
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

type NormalizedMealPlanDay = {
  dayNumber: number;
  lunchPlaceId: string | null;
  dinnerPlaceId: string | null;
};

type RouteLikePoint = {
  latitude: number;
  longitude: number;
};

type StopCreateInput = {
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

function getFallbackTravelMinutesByTransport(mode: ItineraryTransportMode) {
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
        earliestStartMinute: 12 * 60,
        latestStartMinute: 15 * 60,
        durationMinutes: 75,
      };
    case ItineraryPace.INTENSIVE:
      return {
        earliestStartMinute: 12 * 60,
        latestStartMinute: 15 * 60,
        durationMinutes: 45,
      };
    case ItineraryPace.BALANCED:
    default:
      return {
        earliestStartMinute: 12 * 60,
        latestStartMinute: 15 * 60,
        durationMinutes: 60,
      };
  }
}

function getDinnerWindowByPace(pace: ItineraryPace) {
  switch (pace) {
    case ItineraryPace.RELAXED:
      return {
        earliestStartMinute: 17 * 60,
        durationMinutes: 90,
      };
    case ItineraryPace.INTENSIVE:
      return {
        earliestStartMinute: 17 * 60,
        durationMinutes: 60,
      };
    case ItineraryPace.BALANCED:
    default:
      return {
        earliestStartMinute: 17 * 60,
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

function normalizeMealPlan(
  rawPlan: MealPlanDayInput[] | undefined,
  daysCount: number
): NormalizedMealPlanDay[] {
  const safePlan = Array.isArray(rawPlan) ? rawPlan : [];

  return Array.from({ length: daysCount }, (_, index) => {
    const dayNumber = index + 1;
    const existingDay = safePlan.find((day) => Number(day.dayNumber) === dayNumber);

    return {
      dayNumber,
      lunchPlaceId: existingDay?.lunchPlaceId?.trim() || null,
      dinnerPlaceId: existingDay?.dinnerPlaceId?.trim() || null,
    };
  });
}

function toRouteLikePoint(place: {
  latitude: unknown;
  longitude: unknown;
}): RouteLikePoint {
  return {
    latitude: Number(place.latitude),
    longitude: Number(place.longitude),
  };
}

async function getTravelMinutesForOrderedPoints(params: {
  orderedPoints: RouteLikePoint[];
  transportMode: ItineraryTransportMode;
}) {
  const { orderedPoints, transportMode } = params;

  if (orderedPoints.length < 2) {
    return [];
  }

  if (
    transportMode === ItineraryTransportMode.WALKING ||
    transportMode === ItineraryTransportMode.DRIVING
  ) {
    try {
      return await getRealSegmentTravelMinutes({
        orderedPoints,
        travelMode:
          transportMode === ItineraryTransportMode.DRIVING
            ? "DRIVING"
            : "WALKING",
      });
    } catch (error) {
      console.log("Real travel minutes fallback:", error);
    }
  }

  const fallback = getFallbackTravelMinutesByTransport(transportMode);
  return Array.from({ length: orderedPoints.length - 1 }, () => {
    return fallback.betweenPlaces;
  });
}

async function getTravelMinutesBetweenPoints(params: {
  fromPoint: RouteLikePoint | null;
  toPoint: RouteLikePoint | null;
  transportMode: ItineraryTransportMode;
  fallbackMinutes: number;
}) {
  const { fromPoint, toPoint, transportMode, fallbackMinutes } = params;

  if (!fromPoint || !toPoint) {
    return 0;
  }

  const minutes = await getTravelMinutesForOrderedPoints({
    orderedPoints: [fromPoint, toPoint],
    transportMode,
  });

  return minutes[0] ?? fallbackMinutes;
}

async function canPlaceFitInDay(params: {
  currentDayPlaces: DaySelectionPlace[];
  candidatePlace: DaySelectionPlace;
  dayConfig: NormalizedAccommodationPlanDay;
  dayMealConfig: NormalizedMealPlanDay;
  startAccommodation?: RouteLikePoint | null;
  endAccommodation?: RouteLikePoint | null;
  startTimeMinutes: number;
  endTimeMinutes: number;
  pace: ItineraryPace;
  transportMode: ItineraryTransportMode;
}) {
  const {
    currentDayPlaces,
    candidatePlace,
    dayConfig,
    dayMealConfig,
    startAccommodation,
    endAccommodation,
    startTimeMinutes,
    endTimeMinutes,
    pace,
    transportMode,
  } = params;

  const points: RouteLikePoint[] = [];

  if (dayConfig.startAccommodationPlaceId && startAccommodation) {
    points.push(startAccommodation);
  }

  for (const place of currentDayPlaces) {
    points.push({
      latitude: place.latitude,
      longitude: place.longitude,
    });
  }

  points.push({
    latitude: candidatePlace.latitude,
    longitude: candidatePlace.longitude,
  });

  if (dayConfig.endAccommodationPlaceId && endAccommodation) {
    points.push(endAccommodation);
  }

  const travelMinutes = await getTravelMinutesForOrderedPoints({
    orderedPoints: points,
    transportMode,
  });

  const totalTravelMinutes = travelMinutes.reduce((sum, value) => sum + value, 0);

  const totalVisitMinutes =
    currentDayPlaces.reduce((sum, place) => sum + place.visitDurationMinutes, 0) +
    candidatePlace.visitDurationMinutes;

  const reservedMealMinutes =
    (dayMealConfig.lunchPlaceId ? getLunchDurationByPace(pace) : 0) +
    (dayMealConfig.dinnerPlaceId ? getDinnerDurationByPace(pace) : 0);

  const paceBufferMinutes =
    (currentDayPlaces.length + 1) * getPaceBufferMinutes(pace);

  const totalRequiredMinutes =
    totalTravelMinutes +
    totalVisitMinutes +
    reservedMealMinutes +
    paceBufferMinutes;

  return totalRequiredMinutes <= endTimeMinutes - startTimeMinutes;
}

async function buildDayPlaceBuckets(params: {
  sortedPlaces: DaySelectionPlace[];
  daysCount: number;
  maxPlacesPerDay: number;
  startTimeMinutes: number;
  endTimeMinutes: number;
  pace: ItineraryPace;
  transportMode: ItineraryTransportMode;
  accommodationPlan: NormalizedAccommodationPlanDay[];
  mealPlan: NormalizedMealPlanDay[];
  hotelMap: Map<string, any>;
}) {
  const {
    sortedPlaces,
    daysCount,
    maxPlacesPerDay,
    startTimeMinutes,
    endTimeMinutes,
    pace,
    transportMode,
    accommodationPlan,
    mealPlan,
    hotelMap,
  } = params;

  const days: DaySelectionPlace[][] = Array.from({ length: daysCount }, () => []);
  const excludedPlaces: DaySelectionPlace[] = [];
  const remainingPlaces = [...sortedPlaces];

  while (remainingPlaces.length > 0) {
    const place = remainingPlaces.shift() as DaySelectionPlace;
    let placed = false;

    for (let dayIndex = 0; dayIndex < daysCount; dayIndex++) {
      const currentDay = days[dayIndex];
      const dayConfig = accommodationPlan[dayIndex];
      const dayMealConfig = mealPlan[dayIndex];

      if (currentDay.length >= maxPlacesPerDay) {
        continue;
      }

      const startAccommodation = dayConfig?.startAccommodationPlaceId
        ? hotelMap.get(dayConfig.startAccommodationPlaceId)
        : null;

      const endAccommodation = dayConfig?.endAccommodationPlaceId
        ? hotelMap.get(dayConfig.endAccommodationPlaceId)
        : null;

      const fitsInDay = await canPlaceFitInDay({
        currentDayPlaces: currentDay,
        candidatePlace: place,
        dayConfig,
        dayMealConfig,
        startAccommodation: startAccommodation
          ? toRouteLikePoint(startAccommodation)
          : null,
        endAccommodation: endAccommodation
          ? toRouteLikePoint(endAccommodation)
          : null,
        startTimeMinutes,
        endTimeMinutes,
        pace,
        transportMode,
      });

      if (fitsInDay) {
        currentDay.push(place);
        placed = true;
        break;
      }
    }

    if (!placed) {
      excludedPlaces.push(place);
    }
  }

  return { days, excludedPlaces };
}

function canFitStopBeforeEnd(params: {
  currentMinute: number;
  travelMinutesToStop: number;
  stopDurationMinutes: number;
  endTimeMinutes: number;
}) {
  const {
    currentMinute,
    travelMinutesToStop,
    stopDurationMinutes,
    endTimeMinutes,
  } = params;

  return currentMinute + travelMinutesToStop + stopDurationMinutes <= endTimeMinutes;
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

    const restaurantPlaces = tripPlaces.filter(
      (place) =>
        place.category === TripPlaceCategory.RESTAURANT ||
        place.category === TripPlaceCategory.CAFE
    );

    const restaurantMap = new Map(
      restaurantPlaces.map((restaurant) => [restaurant.id, restaurant])
    );

    const accommodationPlan = normalizeAccommodationPlan(
      body.accommodationPlan,
      daysCount
    );

    const mealPlan = normalizeMealPlan(body.mealPlan, daysCount);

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

    for (const dayMeal of mealPlan) {
      if (dayMeal.lunchPlaceId && !restaurantMap.has(dayMeal.lunchPlaceId)) {
        return NextResponse.json(
          {
            message: `Invalid lunch restaurant for day ${dayMeal.dayNumber}`,
          },
          { status: 400 }
        );
      }

      if (dayMeal.dinnerPlaceId && !restaurantMap.has(dayMeal.dinnerPlaceId)) {
        return NextResponse.json(
          {
            message: `Invalid dinner restaurant for day ${dayMeal.dayNumber}`,
          },
          { status: 400 }
        );
      }
    }

    const mealPlaceIds = new Set<string>();

    for (const dayMeal of mealPlan) {
      if (dayMeal.lunchPlaceId) {
        mealPlaceIds.add(dayMeal.lunchPlaceId);
      }

      if (dayMeal.dinnerPlaceId) {
        mealPlaceIds.add(dayMeal.dinnerPlaceId);
      }
    }

    const candidatePlaces: DaySelectionPlace[] = tripPlaces
      .filter((place) => place.category !== TripPlaceCategory.HOTEL)
      .filter((place) => !mealPlaceIds.has(place.id))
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

    const { days: selectedPlacesByDay, excludedPlaces } =
      await buildDayPlaceBuckets({
        sortedPlaces,
        daysCount,
        maxPlacesPerDay,
        startTimeMinutes,
        endTimeMinutes,
        pace,
        transportMode,
        accommodationPlan,
        mealPlan,
        hotelMap,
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
            .filter(
              (optimizedPoint) =>
                optimizedPoint &&
                typeof optimizedPoint.tripPlaceId === "string" &&
                optimizedPoint.tripPlaceId.trim()
            )
            .map((optimizedPoint) =>
              dayPlaces.find((place) => place.id === optimizedPoint.tripPlaceId)
            )
            .filter((place): place is DaySelectionPlace => Boolean(place));

          if (reorderedDayPlaces.length !== dayPlaces.length) {
            console.log("Reorder fallback: invalid or incomplete optimized points", {
              originalDayPlacesLength: dayPlaces.length,
              reorderedDayPlacesLength: reorderedDayPlaces.length,
              orderedPointsLength: optimizedResult.orderedPoints.length,
            });

            optimizedPlacesByDay.push(dayPlaces);
          } else {
            optimizedPlacesByDay.push(reorderedDayPlaces);
          }
        } catch (error) {
          console.log("Day optimization fallback:", error);
          optimizedPlacesByDay.push(dayPlaces);
        }
      } else {
        optimizedPlacesByDay.push(dayPlaces);
      }
    }

    const fallbackTravelTimes = getFallbackTravelMinutesByTransport(transportMode);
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
      maxPlacesPerDay,
      accommodationPlan,
      mealPlan,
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

    const stopCreateData: StopCreateInput[] = [];

    for (let dayIndex = 0; dayIndex < optimizedPlacesByDay.length; dayIndex++) {
      const dayNumber = dayIndex + 1;
      const dayPlaces = optimizedPlacesByDay[dayIndex];
      const dayConfig = accommodationPlan[dayIndex];
      const dayMealConfig = mealPlan[dayIndex];

      const startAccommodation =
        dayConfig.startAccommodationPlaceId
          ? hotelMap.get(dayConfig.startAccommodationPlaceId)
          : null;

      const endAccommodation =
        dayConfig.endAccommodationPlaceId
          ? hotelMap.get(dayConfig.endAccommodationPlaceId)
          : null;

      const lunchPlace =
        dayMealConfig?.lunchPlaceId
          ? restaurantMap.get(dayMealConfig.lunchPlaceId)
          : null;

      const dinnerPlace =
        dayMealConfig?.dinnerPlaceId
          ? restaurantMap.get(dayMealConfig.dinnerPlaceId)
          : null;

      if (
        dayPlaces.length === 0 &&
        !startAccommodation &&
        !endAccommodation &&
        !lunchPlace &&
        !dinnerPlace
      ) {
        continue;
      }

      let currentMinute = startTimeMinutes;
      let stopOrder = 1;
      let currentPoint: RouteLikePoint | null = null;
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

        currentPoint = toRouteLikePoint(startAccommodation);
        stopOrder += 1;
      }

      for (let placeIndex = 0; placeIndex < dayPlaces.length; placeIndex++) {
        const place = dayPlaces[placeIndex];
        const placePoint = toRouteLikePoint(place);

        const travelToPlace = await getTravelMinutesBetweenPoints({
          fromPoint: currentPoint,
          toPoint: placePoint,
          transportMode,
          fallbackMinutes: fallbackTravelTimes.betweenPlaces,
        });

        const projectedPlaceStartMinute = currentMinute + travelToPlace;
        const projectedPlaceEndMinute =
          projectedPlaceStartMinute + place.visitDurationMinutes;

        if (lunchPlace && !lunchInserted) {
          const lunchPoint = toRouteLikePoint(lunchPlace);

          const travelToLunch = await getTravelMinutesBetweenPoints({
            fromPoint: currentPoint,
            toPoint: lunchPoint,
            transportMode,
            fallbackMinutes: fallbackTravelTimes.betweenPlaces,
          });

          const lunchStartMinute = Math.max(
            currentMinute + travelToLunch,
            lunchWindow.earliestStartMinute
          );

          const lunchEndMinute = lunchStartMinute + lunchWindow.durationMinutes;

          const shouldInsertLunchNow =
            projectedPlaceEndMinute > lunchWindow.latestStartMinute ||
            (currentMinute >= lunchWindow.earliestStartMinute &&
              currentMinute <= lunchWindow.latestStartMinute);

          if (
            shouldInsertLunchNow &&
            lunchStartMinute <= lunchWindow.latestStartMinute &&
            canFitStopBeforeEnd({
              currentMinute,
              travelMinutesToStop: travelToLunch,
              stopDurationMinutes: lunchWindow.durationMinutes,
              endTimeMinutes,
            })
          ) {
            stopCreateData.push({
              itineraryId: createdItinerary.id,
              tripPlaceId: lunchPlace.id,
              dayNumber,
              stopOrder,
              type: ItineraryStopType.MEAL,
              title: `Lunch at ${lunchPlace.name}`,
              address: lunchPlace.address,
              latitude: Number(lunchPlace.latitude),
              longitude: Number(lunchPlace.longitude),
              startMinute: lunchStartMinute,
              endMinute: lunchEndMinute,
              travelMinutesFromPrevious: travelToLunch,
              notes: null,
            });

            currentMinute = lunchEndMinute;
            currentPoint = lunchPoint;
            stopOrder += 1;
            lunchInserted = true;
          }
        }

        const finalTravelToPlace = await getTravelMinutesBetweenPoints({
          fromPoint: currentPoint,
          toPoint: placePoint,
          transportMode,
          fallbackMinutes: fallbackTravelTimes.betweenPlaces,
        });

        if (
          currentMinute + finalTravelToPlace + place.visitDurationMinutes >
          endTimeMinutes
        ) {
          continue;
        }

        currentMinute += finalTravelToPlace;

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
          travelMinutesFromPrevious: finalTravelToPlace,
          notes: place.notes,
        });

        currentMinute += place.visitDurationMinutes;
        currentPoint = placePoint;
        stopOrder += 1;
      }

      if (lunchPlace && !lunchInserted) {
        const lunchPoint = toRouteLikePoint(lunchPlace);

        const travelToLunch = await getTravelMinutesBetweenPoints({
          fromPoint: currentPoint,
          toPoint: lunchPoint,
          transportMode,
          fallbackMinutes: fallbackTravelTimes.betweenPlaces,
        });

        const lunchStartMinute = Math.max(
          currentMinute + travelToLunch,
          lunchWindow.earliestStartMinute
        );

        const lunchEndMinute = lunchStartMinute + lunchWindow.durationMinutes;

        if (
          lunchStartMinute <= lunchWindow.latestStartMinute &&
          lunchEndMinute <= endTimeMinutes
        ) {
          stopCreateData.push({
            itineraryId: createdItinerary.id,
            tripPlaceId: lunchPlace.id,
            dayNumber,
            stopOrder,
            type: ItineraryStopType.MEAL,
            title: `Lunch at ${lunchPlace.name}`,
            address: lunchPlace.address,
            latitude: Number(lunchPlace.latitude),
            longitude: Number(lunchPlace.longitude),
            startMinute: lunchStartMinute,
            endMinute: lunchEndMinute,
            travelMinutesFromPrevious: travelToLunch,
            notes: null,
          });

          currentMinute = lunchEndMinute;
          currentPoint = lunchPoint;
          stopOrder += 1;
          lunchInserted = true;
        }
      }

      if (dinnerPlace && !dinnerInserted) {
        const dinnerPoint = toRouteLikePoint(dinnerPlace);

        const travelToDinner = await getTravelMinutesBetweenPoints({
          fromPoint: currentPoint,
          toPoint: dinnerPoint,
          transportMode,
          fallbackMinutes: fallbackTravelTimes.betweenPlaces,
        });

        const dinnerStartMinute = Math.max(
          currentMinute + travelToDinner,
          dinnerWindow.earliestStartMinute
        );

        const dinnerEndMinute = dinnerStartMinute + dinnerWindow.durationMinutes;

        if (dinnerEndMinute <= endTimeMinutes) {
          stopCreateData.push({
            itineraryId: createdItinerary.id,
            tripPlaceId: dinnerPlace.id,
            dayNumber,
            stopOrder,
            type: ItineraryStopType.MEAL,
            title: `Dinner at ${dinnerPlace.name}`,
            address: dinnerPlace.address,
            latitude: Number(dinnerPlace.latitude),
            longitude: Number(dinnerPlace.longitude),
            startMinute: dinnerStartMinute,
            endMinute: dinnerEndMinute,
            travelMinutesFromPrevious: travelToDinner,
            notes: null,
          });

          currentMinute = dinnerEndMinute;
          currentPoint = dinnerPoint;
          stopOrder += 1;
          dinnerInserted = true;
        }
      }

      if (endAccommodation) {
        const endPoint = toRouteLikePoint(endAccommodation);

        const travelToAccommodation = await getTravelMinutesBetweenPoints({
          fromPoint: currentPoint,
          toPoint: endPoint,
          transportMode,
          fallbackMinutes: fallbackTravelTimes.toAccommodation,
        });

        const arrivalMinute = Math.min(
          currentMinute + travelToAccommodation,
          endTimeMinutes
        );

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
          startMinute: arrivalMinute,
          endMinute: arrivalMinute,
          travelMinutesFromPrevious: travelToAccommodation,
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
        excludedPlaces: excludedPlaces.map((place) => ({
          id: place.id,
          name: place.name,
          address: place.address,
          visitDurationMinutes: place.visitDurationMinutes,
          priority: place.priority,
          isPinned: place.isPinned,
        })),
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