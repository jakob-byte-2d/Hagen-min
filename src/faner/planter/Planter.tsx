import { useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { Kort } from "../../komponenter/Kort";
import { Knapp } from "../../komponenter/Knapp";
import { Blomst } from "../../komponenter/Blomst";
import { Ark } from "../../komponenter/Ark";
import { Feilmelding } from "../../komponenter/Felt";
import { feilmelding } from "../../lib/innlogging";
import { sokPlanter } from "../../lib/planter";
import { utkastFraPlante } from "../../lib/utkast";
import type { Hage } from "../../data/hage";
import type { Plante } from "../../data/planter";
import { PlanteSkjema } from "../felles/PlanteSkjema";
import { PlanteKort } from "./PlanteKort";

interface Props {
  hage: Hage;
  navnFor: (id: string | null) => string | undefined;
  gaTilLeggTil: () => void;
  visPaKartet: (planteId: string) => void;
  plasser: (planteId: string) => void;
}

export function Planter({ hage, navnFor, gaTilLeggTil, visPaKartet, plasser }: Props) {
  const [sok, setSok] = useState("");
  const [redigerer, setRedigerer] = useState<Plante | null>(null);
  const treff = useMemo(() => sokPlanter(hage.planter, sok), [hage.planter, sok]);

  if (hage.laster) return <Laster tekst="Henter hagen …" />;

  if (hage.planter.length === 0) {
    return (
      <Kort className="p-6 text-center">
        {hage.hentFeil ? (
          <>
            <p className="text-sm text-varsel">{hage.hentFeil}</p>
            <Knapp onClick={() => hage.hent(true)} className="mt-3">
              Prøv igjen
            </Knapp>
          </>
        ) : (
          <>
            <Blomst storrelse={36} className="mx-auto" />
            <h2 className="mt-3 font-serif text-xl text-skog">Hagen er tom foreløpig</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-dempet">
              Legg til den første planten, så bygger dere hagen sammen.
            </p>
            <Knapp onClick={gaTilLeggTil} className="mt-4">
              <Plus size={16} /> Legg til en plante
            </Knapp>
          </>
        )}
      </Kort>
    );
  }

  return (
    <div className="space-y-3">
      {hage.hentFeil && <Feilmelding>{hage.hentFeil}</Feilmelding>}

      <label className="flex min-h-11 items-center gap-2 rounded-full border border-kant bg-white px-3">
        <Search size={15} className="shrink-0 text-dempet" />
        <input
          value={sok}
          onChange={(e) => setSok(e.target.value)}
          placeholder="Søk i navn, sted eller notater"
          aria-label="Søk"
          className="w-full bg-transparent py-2 text-base text-tekst outline-none"
        />
        {sok && (
          <button type="button" onClick={() => setSok("")} className="p-1 text-dempet" aria-label="Tøm søket">
            <X size={15} />
          </button>
        )}
      </label>

      <div className="px-1 font-mono text-xs tracking-widest text-dempet uppercase">
        {treff.length} av {hage.planter.length} planter
      </div>

      {treff.map((p) => (
        <PlanteKort
          key={p.id}
          plante={p}
          navnFor={navnFor}
          rediger={() => setRedigerer(p)}
          visPaKartet={() => visPaKartet(p.id)}
          plasser={() => plasser(p.id)}
        />
      ))}

      {treff.length === 0 && (
        <Kort className="p-5 text-center text-sm text-dempet">Ingen planter passer søket. Prøv et kortere ord.</Kort>
      )}

      {redigerer && (
        <Ark tittel="Rediger plante" lukk={() => setRedigerer(null)}>
          <PlanteSkjema
            start={utkastFraPlante(redigerer)}
            knappetekst="Lagre endringer"
            vedLagre={async (u) => {
              await hage.lagre(u);
              setRedigerer(null);
            }}
            vedAvbryt={() => setRedigerer(null)}
            ekstra={
              <SlettKnapp
                navn={redigerer.navn}
                slett={async () => {
                  await hage.slett(redigerer.id);
                  setRedigerer(null);
                }}
              />
            }
          />
        </Ark>
      )}
    </div>
  );
}

function SlettKnapp({ navn, slett }: { navn: string; slett: () => Promise<void> }) {
  const [bekreft, setBekreft] = useState(false);
  const [sletter, setSletter] = useState(false);
  const [feil, setFeil] = useState("");

  if (!bekreft) {
    return (
      <Knapp variant="fare" onClick={() => setBekreft(true)} className="mt-2 w-full">
        <Trash2 size={16} /> Slett planten
      </Knapp>
    );
  }
  return (
    <div className="mt-2 space-y-2 rounded-xl border border-varsel-kant p-3">
      <p className="text-sm text-tekst">
        {navn} slettes for godt, med oppgaver og plassering. Det kan ikke angres.
      </p>
      <Feilmelding>{feil}</Feilmelding>
      <div className="flex gap-2">
        <Knapp
          variant="fare"
          disabled={sletter}
          className="flex-1"
          onClick={async () => {
            setSletter(true);
            setFeil("");
            try {
              await slett();
            } catch (e) {
              setFeil(feilmelding(e));
              setSletter(false);
            }
          }}
        >
          <Trash2 size={16} /> {sletter ? "Sletter …" : "Slett for godt"}
        </Knapp>
        <Knapp variant="sekundar" onClick={() => setBekreft(false)} className="flex-1">
          Avbryt
        </Knapp>
      </div>
    </div>
  );
}

export function Laster({ tekst }: { tekst: string }) {
  return (
    <Kort className="flex flex-col items-center gap-3 py-8">
      <Blomst storrelse={44} className="blomstre" />
      <div className="text-sm text-dempet">{tekst}</div>
    </Kort>
  );
}
