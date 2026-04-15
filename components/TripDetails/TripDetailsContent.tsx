"use client";

import { useState } from "react";
import TripContextHeader from "@/components/TripDetails/TripContextHeader";
import TripTabs from "@/components/TripDetails/TripTabs";
import SplitTheBillTab from "@/components/TripDetails/SplitTheBillTab";
import OptimizeTripTab from "@/components/TripDetails/OptimizeTripTab";

type Member = {
  id: string;
  email: string;
  name: string | null;
};

type Settlement = {
  id: string;
  title: string;
  fromUserId: string;
  toUserId: string;
  amount: string;
  currencyCode?: string | null;
  currencySymbol?: string | null;
  status: "PENDING" | "COMPLETED";
  confirmedAt: string | null;
  fromUser: {
    id: string;
    name: string | null;
    email: string;
  };
  toUser: {
    id: string;
    name: string | null;
    email: string;
  };
};

type Trip = {
  id: string;
  title: string;
  destinationName: string;
  destinationCountry?: string | null;
  startDate: string;
  endDate: string;
  inviteCode: string;
  defaultCurrencyCode?: string | null;
  defaultCurrencySymbol?: string | null;
};

type TripDetailsContentProps = {
  trip: Trip;
  members: Member[];
  settlements: Settlement[];
  currentUserId: string;
};

export default function TripDetailsContent({
  trip,
  members,
  settlements,
  currentUserId,
}: TripDetailsContentProps) {
  const [activeTab, setActiveTab] = useState<"split" | "optimize">("split");

  return (
    <div className="space-y-8">
      <TripContextHeader trip={trip} membersCount={members.length} />

      <TripTabs activeTab={activeTab} onChangeTab={setActiveTab} />

      {activeTab === "split" ? (
        <SplitTheBillTab
          tripId={trip.id}
          settlements={settlements}
          currentUserId={currentUserId}
          members={members}
          defaultCurrencyCode={trip.defaultCurrencyCode}
          defaultCurrencySymbol={trip.defaultCurrencySymbol}
        />
      ) : (
        <OptimizeTripTab tripId={trip.id} />
      )}
    </div>
  );
}