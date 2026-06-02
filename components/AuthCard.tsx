"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, ArrowRight } from "lucide-react";

type AuthCardProps = {
  title: string;
  subtitle: string;
  buttonText: string;
  mode?: "login" | "register";
};

export default function AuthCard({
  title,
  subtitle,
  buttonText,
  mode = "login",
}: AuthCardProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (!trimmedEmail) {
      setError("Te rog introdu adresa de email.");
      return;
    }

    if (!password) {
      setError("Te rog introdu parola.");
      return;
    }

    if (isRegister && password.length < 8) {
      setError("Parola trebuie să aibă cel puțin 8 caractere.");
      return;
    }

    setLoading(true);

    try {
      const url = isRegister ? "/api/auth/register" : "/api/auth/login";

      const body = isRegister
        ? {
            name: trimmedName,
            email: trimmedEmail,
            password,
          }
        : {
            email: trimmedEmail,
            password,
          };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "A apărut o eroare. Încearcă din nou.");
        return;
      }

      if (isRegister) {
        router.push("/login");
      } else {
        router.push("/trips");
        router.refresh();
      }
    } catch {
      setError("Nu s-a putut conecta la server. Verifică internetul.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-[32px] border border-white/20 bg-white/10 px-8 py-10 text-white shadow-2xl backdrop-blur-xl">
      <div className="mb-8 text-center">
        <div className="mb-4 text-3xl font-bold">TripSync</div>
        <h1 className="mb-3 text-4xl font-bold">{title}</h1>
        <p className="text-base leading-7 text-white/80">{subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {isRegister ? (
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
            <User size={20} className="text-white/70" />
            <input
              type="text"
              placeholder="Numele tău"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-transparent text-white outline-none placeholder:text-white/50"
            />
          </div>
        ) : null}

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
          <Mail size={20} className="text-white/70" />
          <input
            type="email"
            placeholder="Email-ul tău"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-transparent text-white outline-none placeholder:text-white/50"
          />
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
          <Lock size={20} className="text-white/70" />
          <input
            type="password"
            placeholder={isRegister ? "Parolă, minim 8 caractere" : "Parola"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-transparent text-white outline-none placeholder:text-white/50"
          />
        </div>

        {!isRegister ? (
          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-sm font-semibold text-rose-300 transition-colors duration-300 hover:text-orange-200"
            >
              Am uitat parola?
            </Link>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-2xl border border-red-200/30 bg-red-500/15 px-4 py-3 text-sm font-medium text-red-100">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 py-4 text-lg font-semibold text-white shadow-lg shadow-rose-500/20 transition-all duration-300 hover:scale-[1.02] hover:from-rose-400 hover:to-orange-300 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Se procesează..." : buttonText}
          {!loading ? <ArrowRight size={20} /> : null}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-white/80">
        {isRegister ? (
          <>
            Ai deja cont?{" "}
            <Link
              href="/login"
              className="font-semibold text-rose-300 transition-colors duration-300 hover:text-orange-200"
            >
              Conectează-te
            </Link>
          </>
        ) : (
          <>
            Nu ai cont?{" "}
            <Link
              href="/register"
              className="font-semibold text-rose-300 transition-colors duration-300 hover:text-orange-200"
            >
              Creează unul
            </Link>
          </>
        )}
      </div>
    </div>
  );
}