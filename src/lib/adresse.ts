// Adressesøk mot Kartverkets åpne adresse-API (CC BY 4.0).
// https://ws.geonorge.no/adresser/v1

export interface Adresse {
  tekst: string; // «Karl Johans gate 1, 0154 Oslo»
  lon: number;
  lat: number;
}

const BASE = "https://ws.geonorge.no/adresser/v1/sok";

export function byggSokeUrl(sok: string, antall = 5): string | null {
  const renset = sok.trim().replace(/\s+/g, " ");
  if (renset.length < 3) return null;
  const parametre = new URLSearchParams({
    sok: renset,
    fuzzy: "true",
    treffPerSide: String(antall),
    utkoordsys: "4258",
  });
  return `${BASE}?${parametre.toString()}`;
}

// «OSLO» → «Oslo», «NORD-ODAL» → «Nord-Odal»
export function stedsnavn(s: string): string {
  return s
    .toLowerCase()
    .replace(/(^|[\s-])(\p{L})/gu, (_, skille: string, bokstav: string) => skille + bokstav.toUpperCase());
}

interface ApiAdresse {
  adressetekst?: string;
  postnummer?: string;
  poststed?: string;
  representasjonspunkt?: { lat?: number; lon?: number };
}

export function tolkAdresser(svar: unknown): Adresse[] {
  const liste = (svar as { adresser?: ApiAdresse[] } | null)?.adresser;
  if (!Array.isArray(liste)) return [];
  const ut: Adresse[] = [];
  for (const a of liste) {
    const lat = a.representasjonspunkt?.lat;
    const lon = a.representasjonspunkt?.lon;
    if (!a.adressetekst || typeof lat !== "number" || typeof lon !== "number") continue;
    const sted = [a.postnummer, a.poststed ? stedsnavn(a.poststed) : ""].filter(Boolean).join(" ");
    ut.push({ tekst: sted ? `${a.adressetekst}, ${sted}` : a.adressetekst, lon, lat });
  }
  return ut;
}

export async function sokAdresser(sok: string, signal?: AbortSignal): Promise<Adresse[]> {
  const url = byggSokeUrl(sok);
  if (!url) return [];
  const svar = await fetch(url, { signal });
  if (!svar.ok) throw new Error("Adressesøket svarte ikke.");
  return tolkAdresser(await svar.json());
}
