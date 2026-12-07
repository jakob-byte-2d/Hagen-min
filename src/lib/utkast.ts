import { STANDARDFARGE } from "../kart/farger";
import { fraBibliotek, type BibliotekPlante } from "./bibliotek";
import { nyId } from "./id";
import { normMnd, stor, type Gjentas } from "./maneder";

// Utkast: det et skjema redigerer før det lagres. Id-ene lages her,
// så samme utkast kan lagres på nytt uten duplikater hvis nettet svikter.

export interface OppgaveUtkast {
  id: string;
  tekst: string;
  mnd_fra: number;
  mnd_til: number;
  gjentas: Gjentas;
  notat: string;
}

export interface PlanteUtkast {
  id: string;
  erNy: boolean;
  navn: string;
  latinsk_navn: string;
  sted: string;
  plantedato: string; // «YYYY-MM-DD» eller tom
  notater: string;
  herdighet: string;
  plassering: string;
  jord: string;
  vanning: string;
  gjodsling: string;
  beskjaering_naar: string;
  beskjaering_hvordan: string;
  vinterdekking: string;
  sykdommer: string;
  farge: string;
  kilde: "bibliotek" | "manuell";
  bibliotek_navn: string | null;
  oppgaver: OppgaveUtkast[];
}

export const RAD_FELTER = [
  ["herdighet", "Herdighet"],
  ["plassering", "Plassering"],
  ["jord", "Jord"],
  ["vanning", "Vanning"],
  ["gjodsling", "Gjødsling"],
  ["beskjaering_naar", "Beskjæring – når"],
  ["beskjaering_hvordan", "Beskjæring – hvordan"],
  ["vinterdekking", "Vinterdekking"],
  ["sykdommer", "Sykdommer og skadedyr"],
] as const;

export function nyOppgave(): OppgaveUtkast {
  return { id: nyId(), tekst: "", mnd_fra: 5, mnd_til: 5, gjentas: "arlig", notat: "" };
}

export function tomtUtkast(navn = "", sted = ""): PlanteUtkast {
  return {
    id: nyId(),
    erNy: true,
    navn: stor(navn),
    latinsk_navn: "",
    sted: sted.trim(),
    plantedato: "",
    notater: "",
    herdighet: "",
    plassering: "",
    jord: "",
    vanning: "",
    gjodsling: "",
    beskjaering_naar: "",
    beskjaering_hvordan: "",
    vinterdekking: "",
    sykdommer: "",
    farge: STANDARDFARGE,
    kilde: "manuell",
    bibliotek_navn: null,
    oppgaver: [],
  };
}

export function utkastFraBibliotek(b: BibliotekPlante, navn: string, sted: string): PlanteUtkast {
  const { oppgaver, ...felter } = fraBibliotek(b, navn);
  return {
    ...tomtUtkast(navn, sted),
    ...felter,
    oppgaver: oppgaver.map((o) => ({ ...o, id: nyId() })),
  };
}

interface LagretPlante {
  id: string;
  navn: string;
  latinsk_navn: string;
  sted: string;
  plantedato: string | null;
  notater: string;
  herdighet: string;
  plassering: string;
  jord: string;
  vanning: string;
  gjodsling: string;
  beskjaering_naar: string;
  beskjaering_hvordan: string;
  vinterdekking: string;
  sykdommer: string;
  farge: string;
  kilde: string;
  bibliotek_navn: string | null;
  oppgaver: { id: string; tekst: string; mnd_fra: number; mnd_til: number; gjentas: string; notat: string }[];
}

const GJENTAS: readonly Gjentas[] = ["arlig", "manedlig", "ukentlig"];

export function utkastFraPlante(p: LagretPlante): PlanteUtkast {
  return {
    id: p.id,
    erNy: false,
    navn: p.navn,
    latinsk_navn: p.latinsk_navn,
    sted: p.sted,
    plantedato: p.plantedato ?? "",
    notater: p.notater,
    herdighet: p.herdighet,
    plassering: p.plassering,
    jord: p.jord,
    vanning: p.vanning,
    gjodsling: p.gjodsling,
    beskjaering_naar: p.beskjaering_naar,
    beskjaering_hvordan: p.beskjaering_hvordan,
    vinterdekking: p.vinterdekking,
    sykdommer: p.sykdommer,
    farge: p.farge,
    kilde: p.kilde === "bibliotek" ? "bibliotek" : "manuell",
    bibliotek_navn: p.bibliotek_navn,
    oppgaver: p.oppgaver.map((o) => ({
      id: o.id,
      tekst: o.tekst,
      mnd_fra: o.mnd_fra,
      mnd_til: o.mnd_til,
      gjentas: GJENTAS.includes(o.gjentas as Gjentas) ? (o.gjentas as Gjentas) : "arlig",
      notat: o.notat,
    })),
  };
}

// Klar for lagring: renset tekst, tomme oppgaver fjernet. Feil gir en melding på bokmål.
export function klargjor(u: PlanteUtkast): { feil: string } | { utkast: PlanteUtkast } {
  const navn = u.navn.trim().replace(/\s+/g, " ");
  if (!navn) return { feil: "Planten trenger et navn." };
  if (navn.length > 120) return { feil: "Navnet er for langt." };
  if (u.plantedato && !/^\d{4}-\d{2}-\d{2}$/.test(u.plantedato)) return { feil: "Plantedatoen er ugyldig." };
  const oppgaver = u.oppgaver
    .map((o) => ({
      ...o,
      tekst: o.tekst.trim(),
      notat: o.notat.trim(),
      mnd_fra: normMnd(o.mnd_fra) ?? 1,
      mnd_til: normMnd(o.mnd_til) ?? normMnd(o.mnd_fra) ?? 1,
    }))
    .filter((o) => o.tekst.length > 0);
  if (oppgaver.some((o) => o.tekst.length > 200)) return { feil: "En oppgave har for lang tekst." };
  const trim = (s: string) => s.trim();
  return {
    utkast: {
      ...u,
      navn,
      latinsk_navn: trim(u.latinsk_navn),
      sted: trim(u.sted),
      notater: trim(u.notater),
      herdighet: trim(u.herdighet),
      plassering: trim(u.plassering),
      jord: trim(u.jord),
      vanning: trim(u.vanning),
      gjodsling: trim(u.gjodsling),
      beskjaering_naar: trim(u.beskjaering_naar),
      beskjaering_hvordan: trim(u.beskjaering_hvordan),
      vinterdekking: trim(u.vinterdekking),
      sykdommer: trim(u.sykdommer),
      oppgaver,
    },
  };
}
