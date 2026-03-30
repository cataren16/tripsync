import AuthCard from "@/components/AuthCard";

export default function RegisterPage() {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center bg-no-repeat px-4"
      style={{ backgroundImage: "url('/images/login-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-black/30"></div>

      <div className="relative z-10 flex w-full items-center justify-center">
        <AuthCard
          mode="register"
          title="Creează cont"
          subtitle="Fă-ți cont pentru a începe să îți organizezi călătoriile, grupurile și planurile în TripSync."
          buttonText="Creează cont"
        />
      </div>
    </div>
  );
}