import { cookies } from "next/headers";
import Header from "@/components/Header";
import TripDetailsContent from "@/components/TripDetails/TripDetailsContent";
import { getUserFromToken } from "@/lib/auth";

async function getTrip(id: string, token: string) {
  const response = await fetch(`http://localhost:3000/api/trips/${id}`, {
    cache: "no-store",
    headers: {
      Cookie: `token=${token}`,
    },
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  return data.trip;
}

async function getMembers(id: string, token: string) {
  const response = await fetch(`http://localhost:3000/api/trips/${id}/members`, {
    cache: "no-store",
    headers: {
      Cookie: `token=${token}`,
    },
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();

  return data.members.map((member: any) => ({
    id: member.user.id,
    email: member.user.email,
    name: member.user.name,
  }));
}

async function getSettlements(id: string, token: string) {
  const response = await fetch(`http://localhost:3000/api/trips/${id}/settlements`, {
    cache: "no-store",
    headers: {
      Cookie: `token=${token}`,
    },
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return data.settlements;
}

export default async function TripDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    return null;
  }

  const currentUser = await getUserFromToken();

  if (!currentUser) {
    return null;
  }

  const [trip, members, settlements] = await Promise.all([
    getTrip(id, token),
    getMembers(id, token),
    getSettlements(id, token),
  ]);

  if (!trip) {
    return <div>Tripul nu a fost găsit.</div>;
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-800">
      <Header userName={
    members.find((member: any) => member.id === currentUser.userId)?.name ||
    members.find((member: any) => member.id === currentUser.userId)?.email ||
    "Utilizator"
  } />

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8">
        <TripDetailsContent
          trip={trip}
          members={members}
          settlements={settlements}
          currentUserId={currentUser.userId}
        />
      </main>
    </div>
  );
}