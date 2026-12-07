import { supabase } from "./supabase";
import type { Tables } from "./database.types";
import type { PlanteUtkast } from "../lib/utkast";

export type Oppgave = Tables<"oppgaver">;
export type Punkt = Tables<"punkter">;
export type Plante = Tables<"planter"> & { oppgaver: Oppgave[]; punkter: Punkt[] };

export async function hentPlanter(husstandId: string): Promise<Plante[]> {
  const { data, error } = await supabase
    .from("planter")
    .select("*, oppgaver(*), punkter(*)")
    .eq("husstand_id", husstandId)
    .order("opprettet_tid")
    .order("rekkefolge", { referencedTable: "oppgaver" })
    .order("opprettet_tid", { referencedTable: "punkter" });
  if (error) throw error;
  return (data ?? []) as Plante[];
}

// Lagrer planten og oppgavene. Hvert steg tåler å kjøres på nytt (id-ene er laget i appen),
// så en lagring som stoppet halvveis kan prøves igjen uten duplikater.
// Hvem og når settes av databasen.
export async function lagrePlante(husstandId: string, u: PlanteUtkast): Promise<void> {
  const rad = {
    navn: u.navn,
    latinsk_navn: u.latinsk_navn,
    sted: u.sted,
    plantedato: u.plantedato || null,
    notater: u.notater,
    herdighet: u.herdighet,
    plassering: u.plassering,
    jord: u.jord,
    vanning: u.vanning,
    gjodsling: u.gjodsling,
    beskjaering_naar: u.beskjaering_naar,
    beskjaering_hvordan: u.beskjaering_hvordan,
    vinterdekking: u.vinterdekking,
    sykdommer: u.sykdommer,
    farge: u.farge,
    kilde: u.kilde,
    bibliotek_navn: u.bibliotek_navn,
  };

  if (u.erNy) {
    const { error } = await supabase.from("planter").insert({ id: u.id, husstand_id: husstandId, ...rad });
    // 23505: planten ble lagt inn ved et tidligere forsøk.
    if (error && error.code !== "23505") throw error;
  } else {
    const { data, error } = await supabase.from("planter").update(rad).eq("id", u.id).select("id");
    if (error) throw error;
    if (!data?.length) throw new Error("Planten er slettet av noen andre, så endringene ble ikke lagret.");
  }

  const oppgaver = u.oppgaver.map((o, i) => ({
    id: o.id,
    plante_id: u.id,
    tekst: o.tekst,
    mnd_fra: o.mnd_fra,
    mnd_til: o.mnd_til,
    gjentas: o.gjentas,
    notat: o.notat,
    rekkefolge: i,
  }));
  if (oppgaver.length) {
    const { error } = await supabase.from("oppgaver").upsert(oppgaver, { onConflict: "id" });
    if (error) throw error;
  }

  // Fjern oppgaver som er tatt bort i skjemaet.
  let fjern = supabase.from("oppgaver").delete().eq("plante_id", u.id);
  if (oppgaver.length) fjern = fjern.not("id", "in", `(${oppgaver.map((o) => o.id).join(",")})`);
  const { error } = await fjern;
  if (error) throw error;
}

// Lagrer plantens punkter og farge fra plasseringsmodus. Samme mønster som over:
// hvert steg tåler å kjøres på nytt, og punkter som er tatt bort, slettes til slutt.
export async function lagrePlassering(
  planteId: string,
  punkter: { id: string; lon: number; lat: number }[],
  farge: string,
): Promise<void> {
  const { data, error } = await supabase.from("planter").update({ farge }).eq("id", planteId).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Planten er slettet av noen andre, så plasseringen ble ikke lagret.");

  const rader = punkter.map((p) => ({ id: p.id, plante_id: planteId, lon: p.lon, lat: p.lat }));
  if (rader.length) {
    const { error } = await supabase.from("punkter").upsert(rader, { onConflict: "id" });
    if (error) throw error;
  }

  let fjern = supabase.from("punkter").delete().eq("plante_id", planteId);
  if (rader.length) fjern = fjern.not("id", "in", `(${rader.map((p) => p.id).join(",")})`);
  const { error: slettFeil } = await fjern;
  if (slettFeil) throw slettFeil;
}

// Oppgaver og punkter slettes med planten (on delete cascade).
export async function slettPlante(id: string): Promise<void> {
  const { error } = await supabase.from("planter").delete().eq("id", id);
  if (error) throw error;
}
