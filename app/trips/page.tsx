import { cookies } from "next/headers";
import Header from "@/components/Header";
import DashboardContent from "@/components/Dashboard/DashboardContent";
import { type DashboardTrip } from "@/components/Dashboard/TripsSection";
import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function formatDate(dateString: string) {
  const date = new Date(dateString);

  return date.toLocaleDateString("ro-RO", {
    day: "2-digit",
    month: "short",
  });
}

function getTripStatus(
  startDate: string,
  endDate: string
): {
  status: string;
  statusColor: "rose" | "teal" | "slate";
} {
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (end < now) {
    return {
      status: "FINALIZAT",
      statusColor: "slate",
    };
  }

  if (start > now) {
    return {
      status: "VIITOR",
      statusColor: "rose",
    };
  }

  return {
    status: "ÎN CURS",
    statusColor: "teal",
  };
}

async function getCurrentUser() {
  const authUser = await getUserFromToken();

  if (!authUser) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: {
      id: authUser.userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  return dbUser;
}

async function getTrips(currentUserId: string): Promise<DashboardTrip[]> {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  const response = await fetch("http://localhost:3000/api/trips", {
    cache: "no-store",
    headers: {
      Cookie: token ? `token=${token}` : "",
    },
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();

  return data.trips.map((trip: any) => {
    const currentMembership = trip.members.find(
      (member: any) => member.userId === currentUserId
    );

    const role = currentMembership?.role === "ADMIN" ? "ADMIN" : "MEMBER";

    const { status, statusColor } = getTripStatus(
      trip.startDate,
      trip.endDate
    );

    return {
      id: trip.id,
      title: trip.title,
      destinationName: trip.destinationName,
      destinationCountry: trip.destinationCountry,
      startDate: formatDate(trip.startDate),
      endDate: formatDate(trip.endDate),
      inviteCode: trip.inviteCode,
      role,
      status,
      statusColor,
    };
  });
}

export default async function TripsPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return null;
  }

  const trips = await getTrips(currentUser.id);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-800">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-rose-300/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-[520px] w-[520px] rounded-full bg-orange-300/20 blur-3xl" />
        <div className="absolute left-[55%] top-[35%] h-[320px] w-[320px] rounded-full bg-sky-200/20 blur-3xl" />
      </div>

      <Header userName={currentUser.name || currentUser.email} />
      <DashboardContent trips={trips} />
    </div>
  );
}