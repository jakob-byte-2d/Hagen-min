import { useState } from "react";
import { CalendarDays, Map as KartIkon, MapPin, Pencil } from "lucide-react";
import { Kort } from "../../komponenter/Kort";
import { Medaljong } from "../../komponenter/Medaljong";
import { OppgaveListe, Rad, SkjotselsRader, WikiLenke } from "../../komponenter/Detaljer";
import { plantedatoTekst } from "../../lib/dato";
import { historikkTekst } from "../../lib/planter";
import type { Plante } from "../../data/planter";

interface Props {
  plante: Plante;
  navnFor: (id: string | null) => string | undefined;
  rediger: () => void;
  visPaKartet: () => void;
  plasser: () => void;
}

export function PlanteKort({ plante, navnFor, rediger, visPaKartet, plasser }: Props) {
  const [apen, setApen] = useState(false);
  const historikk = historikkTekst(plante, navnFor);

  return (
    <Kort className="overflow-hidden">
      <div className="flex items-start gap-3 p-3">
        <Medaljong farge={plante.farge} />
        <div className="min-w-0 flex-1">
          <div className="font-serif text-lg leading-tight text-skog">{plante.navn}</div>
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
          {historikk && <div className="mt-1 text-xs text-dempet">{historikk}</div>}
        </div>
        <button
          type="button"
          onClick={rediger}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-mose"
          aria-label={`Rediger ${plante.navn}`}
        >
          <Pencil size={16} />
        </button>
      </div>

      <div className="flex border-t border-kant">
        <button
          type="button"
          onClick={() => setApen(!apen)}
          aria-expanded={apen}
          className="min-h-11 flex-1 px-3 py-2 text-left text-xs font-medium tracking-widest text-dempet uppercase"
        >
          {apen ? "Skjul skjøtsel" : "Vis skjøtsel"}
        </button>
        <button
          type="button"
          onClick={plante.punkter.length > 0 ? visPaKartet : plasser}
          className="inline-flex min-h-11 items-center gap-1.5 border-l border-kant px-3 py-2 text-xs font-medium tracking-widest text-skog uppercase"
        >
          <KartIkon size={13} /> {plante.punkter.length > 0 ? "Vis på kartet" : "Plasser på kartet"}
        </button>
      </div>

      {apen && (
        <div className="px-3 pb-2">
          <Rad tittel="Notater" verdi={plante.notater} />
          <SkjotselsRader p={plante} />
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
      )}
    </Kort>
  );
}
