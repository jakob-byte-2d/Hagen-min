import { useState } from "react";
import { CalendarDays, Leaf, Map, Plus, type LucideIcon } from "lucide-react";
import { Blomst } from "./komponenter/Blomst";
import { FANER, STARTFANE, type FaneId } from "./lib/faner";
import { UnderBygging } from "./faner/UnderBygging";

const IKONER: Record<FaneId, LucideIcon> = {
  leggtil: Plus,
  planter: Leaf,
  kart: Map,
  plan: CalendarDays,
};

const INNHOLD: Record<FaneId, { tittel: string; tekst: string }> = {
  leggtil: {
    tittel: "Legg til plante",
    tekst: "Her legger dere inn nye planter fra plantebiblioteket eller selv.",
  },
  planter: {
    tittel: "Hagen min",
    tekst: "Her kommer plantene i hagen, med skjøtsel for hver av dem.",
  },
  kart: {
    tittel: "Hagekartet",
    tekst: "Her kommer kartet over eiendommen, med plantene plassert.",
  },
  plan: {
    tittel: "Hageåret",
    tekst: "Her kommer skjøtselsplanen måned for måned.",
  },
};

export default function App() {
  const [fane, setFane] = useState<FaneId>(STARTFANE);
  const innhold = INNHOLD[fane];

  return (
    <div className="min-h-dvh w-full">
      <div className="mx-auto max-w-md px-3 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        <header className="relative mb-4 overflow-hidden">
          <Blomst
            storrelse={110}
            className="pointer-events-none absolute -top-7 -right-5 opacity-[0.07]"
          />
          <h1 className="font-serif text-3xl leading-none tracking-tight text-skog">Hagen min</h1>
          <p className="mt-1.5 text-sm text-dempet">Versjon 2.0 er under bygging</p>
        </header>

        <main>
          <UnderBygging tittel={innhold.tittel} tekst={innhold.tekst} />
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
                onClick={() => setFane(f.id)}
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
    </div>
  );
}
