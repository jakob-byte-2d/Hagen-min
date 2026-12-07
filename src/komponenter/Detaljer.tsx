import { ExternalLink } from "lucide-react";
import { wikiUrl } from "../lib/bibliotek";
import { GJENTAS_TEKST, periodeTekst, type Gjentas } from "../lib/maneder";
import { typeFor } from "../lib/oppgavetyper";
import { OppgaveIkon } from "./OppgaveIkon";

export function Rad({ tittel, verdi }: { tittel: string; verdi: string | null | undefined }) {
  if (!verdi) return null;
  return (
    <div className="border-t border-kant py-2.5">
      <div className="text-xs font-medium tracking-widest text-dempet uppercase">{tittel}</div>
      <div className="mt-0.5 text-sm leading-relaxed text-tekst">{verdi}</div>
    </div>
  );
}

interface Skjotsel {
  herdighet: string;
  plassering: string;
  jord: string;
  vanning: string;
  gjodsling: string;
  beskjaering_naar: string;
  beskjaering_hvordan: string;
  vinterdekking: string;
  sykdommer: string;
}

// Skjøtselsrådene for en plante, i samme rekkefølge som i 1.2.
export function SkjotselsRader({ p }: { p: Skjotsel }) {
  const beskjaering = [p.beskjaering_naar, p.beskjaering_hvordan].filter(Boolean).join(" — ");
  return (
    <>
      <Rad tittel="Herdighet" verdi={p.herdighet} />
      <Rad tittel="Plassering" verdi={p.plassering} />
      <Rad tittel="Jord" verdi={p.jord} />
      <Rad tittel="Vanning" verdi={p.vanning} />
      <Rad tittel="Gjødsling" verdi={p.gjodsling} />
      <Rad tittel="Beskjæring" verdi={beskjaering} />
      <Rad tittel="Vinterdekking" verdi={p.vinterdekking} />
      <Rad tittel="Sykdommer og skadedyr" verdi={p.sykdommer} />
    </>
  );
}

interface VisOppgave {
  id?: string;
  tekst: string;
  notat: string;
  mnd_fra: number;
  mnd_til: number;
  gjentas: string;
}

export function OppgaveListe({ oppgaver, store = false }: { oppgaver: readonly VisOppgave[]; store?: boolean }) {
  return (
    <div className={store ? "space-y-2" : "space-y-1.5"}>
      {oppgaver.map((o, i) => {
        const periode = `${periodeTekst(o)} · ${GJENTAS_TEKST[o.gjentas as Gjentas] ?? "årlig"}`;
        return store ? (
          <div key={o.id ?? i} className="flex gap-3 rounded-xl border border-kant p-3">
            <OppgaveIkon type={typeFor(o).id} storrelse={16} className="mt-0.5" />
            <div className="min-w-0">
              <div className="text-sm font-medium text-tekst">{o.tekst}</div>
              <div className="mt-0.5 font-mono text-xs tracking-wide text-bark uppercase">{periode}</div>
              {o.notat && <div className="mt-1 text-sm leading-relaxed text-dempet">{o.notat}</div>}
            </div>
          </div>
        ) : (
          <div key={o.id ?? i} className="flex gap-2">
            <OppgaveIkon type={typeFor(o).id} storrelse={13} className="mt-1" />
            <div className="min-w-0 text-sm text-tekst">
              {o.tekst}
              <span className="font-mono text-xs text-bark"> · {periodeTekst(o)}</span>
              {o.notat && <div className="text-xs leading-relaxed text-dempet">{o.notat}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function WikiLenke({ plante }: { plante: { navn: string; bibliotek_navn: string | null } }) {
  return (
    <a
      href={wikiUrl(plante)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-1.5 text-sm text-mose underline"
    >
      <ExternalLink size={13} /> Les om planten på Wikipedia
    </a>
  );
}
