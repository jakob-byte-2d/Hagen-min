// Oppgavetype utledes av oppgaveteksten (løftet fra 1.2). Ikonene ligger i
// src/komponenter/OppgaveIkon.tsx, så denne fila er ren logikk.

export type TypeId = "beskjaering" | "gjodsling" | "vanning" | "vinter" | "plantevern" | "stell" | "annet";

export interface Oppgavetype {
  id: TypeId;
  navn: string;
  ord: readonly string[];
}

export const TYPER: readonly Oppgavetype[] = [
  { id: "beskjaering", navn: "Beskjæring", ord: ["beskjær", "beskjer", "klipp", "skjær", "tynn", "stuss", "kutt", "nedskjær"] },
  { id: "gjodsling", navn: "Gjødsling", ord: ["gjødsl", "gjodsl", "kompost", "næring", "kalk", "møkk", "jorddekk"] },
  { id: "vanning", navn: "Vanning", ord: ["vann", "fukt", "tørke", "drypp"] },
  { id: "vinter", navn: "Vinterdekking", ord: ["vinter", "dekk", "granbar", "frost", "telt", "isoler", "isolér", "hypp"] },
  { id: "plantevern", navn: "Plantevern", ord: ["sopp", "lus", "snegl", "skadedyr", "sjukdom", "sykdom", "insekt", "rust", "meldugg", "mjøldogg"] },
  { id: "stell", navn: "Stell og deling", ord: ["del", "omplant", "flytt", "bind", "støtt", "høst", "plant", "løk", "så", "visne", "styr"] },
];

export const ANNET: Oppgavetype = { id: "annet", navn: "Annet", ord: [] };

export const ALLE_TYPER: readonly Oppgavetype[] = [...TYPER, ANNET];

export function typeFor(o: { tekst?: string | null; notat?: string | null }): Oppgavetype {
  const t = `${o.tekst ?? ""} ${o.notat ?? ""}`.toLowerCase();
  return TYPER.find((type) => type.ord.some((ord) => t.includes(ord))) ?? ANNET;
}
