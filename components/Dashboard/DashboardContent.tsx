"use client";

import { useState } from "react";
import DashboardHero from "@/components/Dashboard/DashboardHero";
import DashboardActions from "@/components/Dashboard/DashboardActions";
import TripsSection, {
  type DashboardTrip,
} from "@/components/Dashboard/TripsSection";
import EmptyState from "@/components/Dashboard/EmptyState";
import CreateTripModal from "@/components/Dashboard/CreateTripModal";
import JoinTripModal from "@/components/Dashboard/JoinTripModal";

type DashboardContentProps = {
  trips: DashboardTrip[];
};

export default function DashboardContent({
  trips,
}: DashboardContentProps) {
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [openJoinModal, setOpenJoinModal] = useState(false);

  return (
    <>
      <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="relative z-10 mb-14 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <DashboardHero />
          <DashboardActions
            onOpenCreateTrip={() => setOpenCreateModal(true)}
            onOpenJoinTrip={() => setOpenJoinModal(true)}
          />
        </section>

        {trips.length > 0 ? (
          <TripsSection trips={trips} />
        ) : (
          <EmptyState
            onOpenCreateTrip={() => setOpenCreateModal(true)}
            onOpenJoinTrip={() => setOpenJoinModal(true)}
          />
        )}
      </main>

      <CreateTripModal
        open={openCreateModal}
        onClose={() => setOpenCreateModal(false)}
      />

      <JoinTripModal
        open={openJoinModal}
        onClose={() => setOpenJoinModal(false)}
      />
    </>
  );
}