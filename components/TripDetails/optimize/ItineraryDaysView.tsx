"use client";

import { useEffect, useState } from "react";
import ItineraryDayCard from "@/components/TripDetails/optimize/ItineraryDayCard";
import type { DayItineraryUI } from "@/components/TripDetails/OptimizeTripTab";

type ItineraryDaysViewProps = {
  days: DayItineraryUI[];
  onDeleteStop: (stopId: string) => void;
};

export default function ItineraryDaysView({
  days,
  onDeleteStop,
}: ItineraryDaysViewProps) {
  const [openDayNumbers, setOpenDayNumbers] = useState<number[]>(
    days.length > 0 ? [days[0].dayNumber] : []
  );

  useEffect(() => {
    if (days.length === 0) {
      setOpenDayNumbers([]);
      return;
    }

    setOpenDayNumbers((currentOpenDays) => {
      const validDays = currentOpenDays.filter((dayNumber) =>
        days.some((day) => day.dayNumber === dayNumber)
      );

      if (validDays.length > 0) {
        return validDays;
      }

      return [days[0].dayNumber];
    });
  }, [days]);

  function handleToggleDay(dayNumber: number) {
    setOpenDayNumbers((currentOpenDays) => {
      const isAlreadyOpen = currentOpenDays.includes(dayNumber);

      if (isAlreadyOpen) {
        return currentOpenDays.filter((value) => value !== dayNumber);
      }

      return [...currentOpenDays, dayNumber].sort((a, b) => a - b);
    });
  }

  return (
    <div className="space-y-4">
      {days.map((day, index) => (
        <ItineraryDayCard
          key={day.dayNumber}
          day={day}
          index={index}
          isOpen={openDayNumbers.includes(day.dayNumber)}
          onToggle={() => handleToggleDay(day.dayNumber)}
          onDeleteStop={onDeleteStop}
        />
      ))}
    </div>
  );
}