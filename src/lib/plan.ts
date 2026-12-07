import { iManed } from "./maneder";
import { ALLE_TYPER, typeFor, type Oppgavetype, type TypeId } from "./oppgavetyper";

// Logikken bak Plan-fanen: én rad per oppgave, filtre og gruppering per måned.

export interface PlanOppgave {
  tekst: string;
  notat: string;
  mnd_fra: number;
  mnd_til: number;
}

export interface PlanPlante {
  id: string;
  navn: string;
  oppgaver: PlanOppgave[];
}

export interface PlanRad {
  planteId: string;
  planteNavn: string;
  oppgave: PlanOppgave;
  type: Oppgavetype;
}

export function lagRader(planter: readonly PlanPlante[]): PlanRad[] {
  return planter.flatMap((p) =>
    p.oppgaver.map((o) => ({ planteId: p.id, planteNavn: p.navn, oppgave: o, type: typeFor(o) })),
  );
}

export function filtrer(rader: readonly PlanRad[], planteId: string | null, typeId: TypeId | null): PlanRad[] {
  return rader.filter((r) => (!planteId || r.planteId === planteId) && (!typeId || r.type.id === typeId));
}

// 12 lister, én per måned (indeks 0 = januar).
export function perManed(rader: readonly PlanRad[]): PlanRad[][] {
  return Array.from({ length: 12 }, (_, i) => rader.filter((r) => iManed(r.oppgave, i + 1)));
}

export interface Gruppe {
  type: Oppgavetype;
  planter: string[];
}

// «Vinterdekking: rododendron, hortensia» – bare plantenavn, hvert navn én gang.
export function grupperPerType(rader: readonly PlanRad[]): Gruppe[] {
  const grupper: Gruppe[] = [];
  for (const r of rader) {
    let g = grupper.find((x) => x.type.id === r.type.id);
    if (!g) {
      g = { type: r.type, planter: [] };
      grupper.push(g);
    }
    if (!g.planter.includes(r.planteNavn)) g.planter.push(r.planteNavn);
  }
  return grupper;
}

export function brukteTyper(rader: readonly PlanRad[]): Oppgavetype[] {
  const ider = new Set(rader.map((r) => r.type.id));
  return ALLE_TYPER.filter((t) => ider.has(t.id));
}
