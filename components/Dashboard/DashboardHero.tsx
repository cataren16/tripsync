export default function DashboardHero() {
  return (
    <section className="relative z-10">
      <div className="max-w-2xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/70 px-3 py-1.5 text-sm font-semibold text-slate-600 backdrop-blur-xl">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-orange-400"></span>
          </span>
          Pregătit pentru următoarea aventură?
        </div>

        <h1 className="mb-4 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl lg:text-6xl">
          Lumea te așteaptă, <br />
          <span className="bg-gradient-to-r from-rose-500 to-orange-400 bg-clip-text text-transparent">
            să o planificăm.
          </span>
        </h1>

        <p className="max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
          Gestionează călătoriile tale, organizează grupurile și pregătește
          fiecare experiență într-un singur loc.
        </p>
      </div>
    </section>
  );
}