import BudgetPredictor from "@/components/Budget/BudgetPredictor";

export default function BudgetPredictPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-3xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-sm font-semibold text-orange-600">
          Estimare inteligentă de buget
        </div>

        <h1 className="mb-4 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
          Calculează rapid
          <span className="bg-gradient-to-r from-rose-500 to-orange-400 bg-clip-text text-transparent">
            {" "}bugetul călătoriei
          </span>
        </h1>

        <p className="max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
          Alege orașul, completează preferințele de călătorie și obține o estimare
          de buget pe baza modelului tău de predicție.
        </p>
      </div>

      <BudgetPredictor />
    </main>
  );
}