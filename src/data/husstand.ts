import { supabase } from "./supabase";
import type { Tables } from "./database.types";

export type Husstand = Tables<"husstander">;
export type Medlem = Tables<"medlemmer">;

export interface MinHusstand {
  husstand: Husstand;
  medlemmer: Medlem[];
  meg: Medlem;
}

// Henter husstanden brukeren er med i, eller null hvis brukeren ikke er med i noen ennå.
export async function hentMinHusstand(brukerId: string): Promise<MinHusstand | null> {
  const { data: mine, error: feil1 } = await supabase
    .from("medlemmer")
    .select("*")
    .eq("bruker_id", brukerId)
    .limit(1);
  if (feil1) throw feil1;
  const meg = mine?.[0];
  if (!meg) return null;

  const [husstandSvar, medlemmerSvar] = await Promise.all([
    supabase.from("husstander").select("*").eq("id", meg.husstand_id).single(),
    supabase.from("medlemmer").select("*").eq("husstand_id", meg.husstand_id).order("opprettet_tid"),
  ]);
  if (husstandSvar.error) throw husstandSvar.error;
  if (medlemmerSvar.error) throw medlemmerSvar.error;

  return { husstand: husstandSvar.data, medlemmer: medlemmerSvar.data ?? [], meg };
}

export async function opprettHusstand(a: {
  navn: string;
  adresse: string;
  lon: number;
  lat: number;
  visningsnavn: string;
}): Promise<void> {
  const { error } = await supabase.rpc("opprett_husstand", {
    p_navn: a.navn,
    p_adresse: a.adresse,
    p_lon: a.lon,
    p_lat: a.lat,
    p_visningsnavn: a.visningsnavn,
  });
  if (error) throw error;
}

// Gir false når ingen husstand har koden.
export async function bliMed(kode: string, visningsnavn: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("bli_med", { p_kode: kode, p_visningsnavn: visningsnavn });
  if (error) throw error;
  return Boolean(data);
}

export async function fjernMedlem(husstandId: string, brukerId: string): Promise<void> {
  const { error } = await supabase
    .from("medlemmer")
    .delete()
    .eq("husstand_id", husstandId)
    .eq("bruker_id", brukerId);
  if (error) throw error;
}

// Innloggingen er anonym og lagres i nettleseren på telefonen.
// Første gang noen starter eller blir med i en hage, opprettes innloggingen.
export async function sikreInnlogging(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return;
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}

export async function nyInvitasjonskode(husstandId: string): Promise<string> {
  const { data, error } = await supabase.rpc("ny_invitasjonskode", { p_husstand: husstandId });
  if (error) throw error;
  return data;
}

export async function endreVisningsnavn(husstandId: string, brukerId: string, navn: string): Promise<void> {
  const { error } = await supabase
    .from("medlemmer")
    .update({ visningsnavn: navn })
    .eq("husstand_id", husstandId)
    .eq("bruker_id", brukerId);
  if (error) throw error;
}
