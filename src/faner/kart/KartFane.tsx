import { useMemo, useState } from "react";
import { CalendarDays, MapPin, X } from "lucide-react";
import { Kort } from "../../komponenter/Kort";
import { Knapp } from "../../komponenter/Knapp";
import { Medaljong } from "../../komponenter/Medaljong";
import { OppgaveListe, Rad, WikiLenke } from "../../komponenter/Detaljer";
import { Kart, type Fokus, type Nal } from "../../kart/Kart";
import { STANDARDFARGE } from "../../kart/farger";
import { usePosisjon } from "../../kart/usePosisjon";
import { tell, tellerTekst, uplassertTekst, type LonLat } from "../../lib/kart";
import { plantedatoTekst } from "../../lib/dato";
import type { Plante } from "../../data/planter";

interface Props {
  planter: Plante[];
  hjem: LonLat | null;
  // Plante som skal vises når fanen åpnes fra «Vis på kartet».
  fokus: { id: string; n: number } | null;
  plasser: (planteId: string) => void;
}

export function KartFane({ planter, hjem, fokus, plasser }: Props) {
  const posisjon = usePosisjon();
  const [valgt, setValgt] = useState<string | null>(fokus?.id ?? null);

  const naler = useMemo<Nal[]>(
    () =>
      planter.flatMap((p) =>
        p.punkter.map((pt) => ({
          id: pt.id,
          planteId: p.id,
          lon: pt.lon,
          lat: pt.lat,
          farge: p.farge || STANDARDFARGE,
          uthevet: p.id === valgt,
        })),
      ),
    [planter, valgt],
  );

  const kartFokus = useMemo<Fokus | null>(() => {
    const p = fokus ? planter.find((x) => x.id === fokus.id) : undefined;
    return p && fokus ? { punkter: p.punkter, n: fokus.n } : null;
  }, [fokus, planter]);

  const telling = tell(planter);
  const plante = valgt ? planter.find((p) => p.id === valgt) : undefined;

  return (
    <div className="space-y-3">
      <Kort className="p-3">
        <h2 className="font-serif text-xl text-skog">Hagekartet</h2>
        <div className="mt-0.5 font-mono text-xs tracking-widest text-dempet uppercase">{tellerTekst(telling)}</div>
        {!hjem && (
          <p className="mt-2 text-sm leading-relaxed text-dempet">
            Husstanden har ingen adresse, så kartet viser hele landet. Zoom inn, eller trykk på posisjonsknappen.
          </p>
        )}
        <Kart
          hjem={hjem}
          naler={naler}
          posisjon={posisjon}
          fokus={kartFokus}
          vedTrykk={(_, nal) => setValgt(nal ? nal.planteId : null)}
          className="mt-3"
          kartKlasse="h-[58dvh] min-h-80"
        />
      </Kort>

      {plante ? (
        <InfoKort plante={plante} lukk={() => setValgt(null)} endre={() => plasser(plante.id)} />
      ) : (
        <Kort className="p-4 text-sm leading-relaxed text-dempet">
          {planter.length === 0
            ? "Legg til planter først, så kan dere plassere dem på kartet."
            : telling.punkter === 0
              ? "Ingen planter er plassert ennå. Åpne en plante under Planter og velg «Plasser på kartet»."
              : "Trykk på en blomst på kartet for å se planten."}
        </Kort>
      )}

      {telling.uplassert > 0 && telling.punkter > 0 && (
        <div className="px-1 text-xs text-dempet">{uplassertTekst(telling.uplassert)}</div>
      )}
    </div>
  );
}

function InfoKort({ plante, lukk, endre }: { plante: Plante; lukk: () => void; endre: () => void }) {
  return (
    <Kort className="p-4">
      <div className="flex items-start gap-3">
        <Medaljong farge={plante.farge} />
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-lg leading-tight text-skog">{plante.navn}</h3>
          {plante.latinsk_navn && <div className="font-serif text-xs text-bark italic">{plante.latinsk_navn}</div>}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dempet">
            {plante.sted && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {plante.sted}
              </span>
            )}
            {plante.plantedato && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} /> {plantedatoTekst(plante.plantedato)}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={lukk}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dempet"
          aria-label="Lukk"
        >
          <X size={16} />
        </button>
      </div>
      <div className="mt-2">
        <Rad tittel="Herdighet" verdi={plante.herdighet} />
        <Rad tittel="Notater" verdi={plante.notater} />
        {plante.oppgaver.length > 0 && (
          <div className="border-t border-kant py-2.5">
            <div className="mb-1.5 text-xs font-medium tracking-widest text-dempet uppercase">Oppgaver</div>
            <OppgaveListe oppgaver={plante.oppgaver} />
          </div>
        )}
        <div className="border-t border-kant pt-1">
          <WikiLenke plante={plante} />
        </div>
      </div>
      <Knapp variant="sekundar" onClick={endre} className="mt-3 w-full">
        <MapPin size={16} /> Endre plassering
      </Knapp>
    </Kort>
  );
}
