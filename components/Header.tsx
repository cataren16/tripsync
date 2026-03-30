"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Plane, LogOut } from "lucide-react";
import { useState } from "react";

type HeaderProps = {
  userName?: string;
};

export default function Header({ userName = "Utilizator" }: HeaderProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const avatarUrl = `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(userName)}`;

  async function handleLogout() {
    setLoading(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });

      router.push("/login");
      router.refresh();
    } catch {
      setLoading(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-400 text-white shadow-lg shadow-rose-500/20">
            <Plane size={18} />
          </div>

          <div className="text-2xl font-extrabold tracking-tight text-slate-800">
            Trip
            <span className="bg-gradient-to-r from-rose-500 to-orange-400 bg-clip-text text-transparent">
              Sync
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden text-right sm:flex sm:flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Călător
            </span>
            <span className="text-sm font-semibold text-slate-900">
              {userName}
            </span>
          </div>

          <div className="relative h-11 w-11 overflow-hidden rounded-full border-[3px] border-white shadow-md">
            <Image
              src={avatarUrl}
              alt="Avatar utilizator"
              fill
              className="object-cover"
              unoptimized
            />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/70 text-slate-500 transition hover:bg-rose-50 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-60 md:flex"
            title="Deconectare"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}