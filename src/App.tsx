import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { CalendarDays, Leaf, Map, Plus, Users, type LucideIcon } from "lucide-react";
import { Blomst } from "./komponenter/Blomst";
import { Kort } from "./komponenter/Kort";
import { Knapp } from "./komponenter/Knapp";
import { FANER, STARTFANE, type FaneId } from "./lib/faner";
import { lagringsTekst } from "./lib/planter";
import { Skall } from "./faner/husstand/Skall";
import { Velkommen } from "./faner/husstand/Velkommen";
import { HusstandSide } from "./faner/husstand/HusstandSide";
import { LeggTil } from "./faner/leggtil/LeggTil";
import { Laster, Planter } from "./faner/planter/Planter";
import { Plan } from "./faner/plan/Plan";
import { harDatabase } from "./data/supabase";
import { useOkt } from "./data/okt";
import { useHage } from "./data/hage";
import type { MinHusstand } from "./data/husstand";

// Kartet (OpenLayers) lastes først når det trengs, så resten av appen starter raskt.
const KartFane = lazy(() => import("./faner/kart/KartFane").then((m) => ({ default: m.KartFane })));
const PlasseringsModus = lazy(() =>
  import("./faner/kart/PlasseringsModus").then((m) => ({ default: m.PlasseringsModus })),
);

const IKONER: Record<FaneId, LucideIcon> = {
  leggtil: Plus,
  planter: Leaf,
  kart: Map,
  plan: CalendarDays,
};

export default function App() {
  const { okt, oppdater } = useOkt();

  if (!harDatabase) {
    return (
      <Skall>
        <Kort className="p-4 text-sm text-dempet">Appen er ikke koblet til databasen.</Kort>
      </Skall>
    );
  }
  if (okt.status === "laster") {
    return (
      <Skall>
        <p className="text-center text-sm text-dempet">Henter hagen …</p>
      </Skall>
    );
  }
  if (okt.status === "feil") {
    return (
      <Skall>
        <Kort className="space-y-3 p-4">
          <p className="text-sm text-varsel">{okt.melding}</p>
          <Knapp onClick={oppdater} className="w-full">
            Prøv igjen
          </Knapp>
        </Kort>
      </Skall>
    );
  }
  if (okt.status === "ny") {
    return <Velkommen ferdig={oppdater} />;
  }

  return <Hagen min={okt.min} oppdater={oppdater} />;
}

// Appen når man er med i en husstand.
function Hagen({ min, oppdater }: { min: MinHusstand; oppdater: () => Promise<void> }) {
  const [fane, setFane] = useState<FaneId>(STARTFANE);
  const [visHusstand, setVisHusstand] = useState(false);
  // Planten som vises når Kart-fanen åpnes fra «Vis på kartet», og planten som plasseres nå.
  const [kartFokus, setKartFokus] = useState<{ id: string; n: number } | null>(null);
  const [plasserer, setPlasserer] = useState<string | null>(null);
  // Husstanden hentes på nytt sammen med plantene, så nye medlemmer får navn.
  const hage = useHage(min.husstand.id, oppdater);

  const navnFor = useCallback(
    (id: string | null) => (id ? min.medlemmer.find((m) => m.bruker_id === id)?.visningsnavn : undefined),
    [min.medlemmer],
  );

  const byttFane = (f: FaneId, fokus: { id: string; n: number } | null = null) => {
    setFane(f);
    setKartFokus(fokus);
    hage.hent();
    window.scrollTo(0, 0);
  };

  const visPaKartet = (id: string) => byttFane("kart", { id, n: Date.now() });
  const hjem =
    min.husstand.lon !== null && min.husstand.lat !== null ? { lon: min.husstand.lon, lat: min.husstand.lat } : null;
  const plantenSomPlasseres = plasserer ? hage.planter.find((p) => p.id === plasserer) : undefined;
  // Er planten slettet i mellomtiden, lukkes plasseringen.
  useEffect(() => {
    if (plasserer && !hage.laster && !plantenSomPlasseres) setPlasserer(null);
  }, [plasserer, hage.laster, plantenSomPlasseres]);

  const status = lagringsTekst(hage.lagring, hage.planter, navnFor);

  return (
    <div className="min-h-dvh w-full">
      <div className="mx-auto max-w-md px-3 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        <header className="relative mb-4 overflow-hidden">
          <Blomst storrelse={110} className="pointer-events-none absolute -top-7 -right-5 opacity-[0.07]" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-serif text-3xl leading-none tracking-tight text-skog">Hagen min</h1>
              <p className="mt-1.5 truncate text-sm text-dempet">{min.husstand.navn}</p>
              {status && (
                <p
                  className={`mt-0.5 truncate text-xs ${hage.lagring.status === "feil" ? "text-varsel" : "text-dempet"}`}
                  aria-live="polite"
                >
                  {status}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setVisHusstand(true)}
              className="relative flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-kant bg-kort px-3 text-sm text-skog"
            >
              <Users size={16} /> Husstand
            </button>
          </div>
        </header>

        <main>
          {fane === "leggtil" && (
            <LeggTil lagre={hage.lagre} gaTilPlanter={() => byttFane("planter")} plasser={setPlasserer} />
          )}
          {fane === "planter" && (
            <Planter
              hage={hage}
              navnFor={navnFor}
              gaTilLeggTil={() => byttFane("leggtil")}
              visPaKartet={visPaKartet}
              plasser={setPlasserer}
            />
          )}
          {fane === "kart" &&
            (hage.laster ? (
              <Laster tekst="Henter kartet …" />
            ) : (
              <Suspense fallback={<Laster tekst="Henter kartet …" />}>
                <KartFane planter={hage.planter} hjem={hjem} fokus={kartFokus} plasser={setPlasserer} />
              </Suspense>
            ))}
          {fane === "plan" && <Plan planter={hage.planter} laster={hage.laster} gaTilLeggTil={() => byttFane("leggtil")} />}
        </main>

        <footer className="mt-8 text-center text-xs leading-relaxed text-dempet">
          Rådene er et utgangspunkt – vurder dem mot deres eget mikroklima og herdighetssone.
        </footer>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-kant bg-kort"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-md">
          {FANER.map((f) => {
            const Ikon = IKONER[f.id];
            const aktiv = fane === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => byttFane(f.id)}
                aria-current={aktiv ? "page" : undefined}
                className={`flex h-16 flex-1 flex-col items-center justify-center gap-1 ${
                  aktiv ? "text-skog" : "text-dempet"
                }`}
              >
                <Ikon size={20} strokeWidth={aktiv ? 2.4 : 1.8} />
                <span className="text-[11px] font-medium">{f.navn}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {visHusstand && <HusstandSide min={min} oppdater={oppdater} lukk={() => setVisHusstand(false)} />}

      {plantenSomPlasseres && (
        <Suspense fallback={null}>
          <PlasseringsModus
            key={plantenSomPlasseres.id}
            plante={plantenSomPlasseres}
            planter={hage.planter}
            hjem={hjem}
            plasser={hage.plasser}
            lukk={() => setPlasserer(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
