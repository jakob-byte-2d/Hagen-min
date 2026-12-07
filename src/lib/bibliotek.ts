import data from "../data/bibliotek.json";
import { stor, type Gjentas } from "./maneder";

// Oppslag i plantebiblioteket (løftet fra 1.2). Biblioteket ligger i src/data/bibliotek.json.

export interface BibliotekOppgave {
  tekst: string;
  mnd_fra: number;
  mnd_til: number;
  gjentas: Gjentas;
  notat: string;
}

export interface BibliotekPlante {
  navn: string;
  latin: string;
  alias: string[];
  herdighet: string;
  plassering: string;
  jord: string;
  vanning: string;
  gjodsling: string;
  beskjaering_naar: string;
  beskjaering_hvordan: string;
  vinterdekking: string;
  sykdommer: string;
  oppgaver: BibliotekOppgave[];
}

export const BIBLIOTEK = data as BibliotekPlante[];

export function normNavn(s: string): string {
  return s
    .toLowerCase()
    .replace(/['’´`"\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Poeng: eksakt treff 100, starter med 80, inneholder 50–70. Terskel 50.
export function finnIBibliotek(inn: string, bibliotek: readonly BibliotekPlante[] = BIBLIOTEK): BibliotekPlante | null {
  const q = normNavn(inn);
  if (q.length < 3) return null;
  const qKompakt = q.replace(/ /g, "");
  let best: BibliotekPlante | null = null;
  let bestPoeng = 0;
  for (const p of bibliotek) {
    for (const a of [normNavn(p.navn), ...p.alias.map(normNavn)]) {
      if (!a) continue;
      let poeng = 0;
      if (q === a || qKompakt === a.replace(/ /g, "")) poeng = 100;
      else if (q.startsWith(a + " ") || a.startsWith(q)) poeng = 80 - Math.abs(a.length - q.length);
      else if (q.includes(a) && a.length >= 4) poeng = 60 + a.length;
      else if (a.includes(q) && q.length >= 4) poeng = 50 + q.length;
      if (poeng > bestPoeng) {
        best = p;
        bestPoeng = poeng;
      }
    }
  }
  return bestPoeng >= 50 ? best : null;
}

// Feltene en plante får fra biblioteket. Brukerens navn beholdes, så sortsnavn bevares.
export function fraBibliotek(b: BibliotekPlante, brukernavn: string) {
  return {
    navn: stor(brukernavn) || b.navn,
    latinsk_navn: b.latin,
    herdighet: b.herdighet,
    plassering: b.plassering,
    jord: b.jord,
    vanning: b.vanning,
    gjodsling: b.gjodsling,
    beskjaering_naar: b.beskjaering_naar,
    beskjaering_hvordan: b.beskjaering_hvordan,
    vinterdekking: b.vinterdekking,
    sykdommer: b.sykdommer,
    kilde: "bibliotek" as const,
    bibliotek_navn: b.navn,
    oppgaver: b.oppgaver.map((o) => ({ ...o })),
  };
}

// Søk på norsk Wikipedia. Bibliotekplanter søker på biblioteknavnet, andre på visningsnavnet.
export function wikiUrl(p: { navn?: string | null; bibliotek_navn?: string | null } | null): string {
  const term = p?.bibliotek_navn || p?.navn || "";
  return "https://no.wikipedia.org/w/index.php?search=" + encodeURIComponent(term);
}
