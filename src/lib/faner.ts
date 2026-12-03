// Bunnfanene, i rekkefølge fra venstre.

export type FaneId = "leggtil" | "planter" | "kart" | "plan";

export interface Fane {
  id: FaneId;
  navn: string;
}

export const FANER: readonly Fane[] = [
  { id: "leggtil", navn: "Legg til" },
  { id: "planter", navn: "Planter" },
  { id: "kart", navn: "Kart" },
  { id: "plan", navn: "Plan" },
];

// Appen åpner på Planter (SPEC.md, avsnitt 4).
export const STARTFANE: FaneId = "planter";
