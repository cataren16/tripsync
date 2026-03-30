import AuthCard from "@/components/AuthCard";

export default function LoginPage() {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center bg-no-repeat px-4"
      style={{ backgroundImage: "url('/images/login-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-black/30"></div>

      <div className="relative z-10 flex w-full items-center justify-center">
        <AuthCard
          mode="login"
          title="Bine ai revenit"
          subtitle="Conectează-te pentru a-ți accesa călătoriile, grupurile și planurile tale."
          buttonText="Explorează"
        />
      </div>
    </div>
  );
}