import { datoKort, klokkeTid } from "./dato";

// Ren logikk for plantelisten: søk, historikk og lagringsstatus.

export interface SokbarPlante {
  navn: string;
  latinsk_navn: string;
  sted: string;
  notater: string;
}

export function sokPlanter<T extends SokbarPlante>(planter: readonly T[], sok: string): T[] {
  const q = sok.trim().toLowerCase();
  if (!q) return [...planter];
  return planter.filter((p) => [p.navn, p.latinsk_navn, p.sted, p.notater].join(" ").toLowerCase().includes(q));
}

export interface Historikk {
  opprettet_av: string | null;
  endret_av: string | null;
  endret_tid: string;
}

// «Lagt til av Jakob · sist endret av Kirsten 3. des». Ukjente (fjernede) medlemmer utelates.
export function historikkTekst(p: Historikk, navnFor: (id: string | null) => string | undefined): string {
  const lagtTil = navnFor(p.opprettet_av);
  const endret = navnFor(p.endret_av);
  const deler: string[] = [];
  if (lagtTil) deler.push(`Lagt til av ${lagtTil}`);
  if (endret && p.endret_av !== p.opprettet_av) {
    deler.push(`${deler.length ? "sist" : "Sist"} endret av ${endret} ${datoKort(p.endret_tid)}`);
  }
  return deler.join(" · ");
}

export type Lagring = { status: "lagrer" } | { status: "feil" } | { status: "hvile" };

// Teksten i toppen: hva som skjer nå, ellers siste endring i hagen.
export function lagringsTekst(
  lagring: Lagring,
  planter: readonly Historikk[],
  navnFor: (id: string | null) => string | undefined,
  na: Date = new Date(),
): string {
  if (lagring.status === "lagrer") return "Lagrer …";
  if (lagring.status === "feil") return "Fikk ikke lagret";
  const siste = planter.reduce<Historikk | null>((a, p) => (!a || p.endret_tid > a.endret_tid ? p : a), null);
  if (!siste) return "";
  const hvem = navnFor(siste.endret_av);
  return `Sist lagret ${klokkeTid(siste.endret_tid, na)}${hvem ? ` av ${hvem}` : ""}`;
}
