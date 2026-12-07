import { useCallback, useState } from "react";
import { CalendarDays, Leaf, Map, Plus, Users, type LucideIcon } from "lucide-react";
import { Blomst } from "./komponenter/Blomst";
import { Kort } from "./komponenter/Kort";
import { Knapp } from "./komponenter/Knapp";
import { FANER, STARTFANE, type FaneId } from "./lib/faner";
import { lagringsTekst } from "./lib/planter";
import { UnderBygging } from "./faner/UnderBygging";
import { Skall } from "./faner/husstand/Skall";
import { Velkommen } from "./faner/husstand/Velkommen";
import { HusstandSide } from "./faner/husstand/HusstandSide";
import { LeggTil } from "./faner/leggtil/LeggTil";
import { Planter } from "./faner/planter/Planter";
import { Plan } from "./faner/plan/Plan";
import { harDatabase } from "./data/supabase";
import { useOkt } from "./data/okt";
import { useHage } from "./data/hage";
import type { MinHusstand } from "./data/husstand";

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
  // Husstanden hentes på nytt sammen med plantene, så nye medlemmer får navn.
  const hage = useHage(min.husstand.id, oppdater);

  const navnFor = useCallback(
    (id: string | null) => (id ? min.medlemmer.find((m) => m.bruker_id === id)?.visningsnavn : undefined),
    [min.medlemmer],
  );

  const byttFane = (f: FaneId) => {
    setFane(f);
    hage.hent();
    window.scrollTo(0, 0);
  };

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
          {fane === "leggtil" && <LeggTil lagre={hage.lagre} gaTilPlanter={() => byttFane("planter")} />}
          {fane === "planter" && <Planter hage={hage} navnFor={navnFor} gaTilLeggTil={() => byttFane("leggtil")} />}
          {fane === "kart" && (
            <UnderBygging tittel="Hagekartet" tekst="Her kommer kartet over eiendommen, med plantene plassert." />
          )}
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
    </div>
  );
}
