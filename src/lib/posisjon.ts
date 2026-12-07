// Ren logikk for telefonens posisjon: tekster og når en posisjon er god nok.
// Posisjonen brukes bare i appen. Den lagres aldri, bortsett fra som punkter brukeren selv lagrer.

// Bedre enn dette regnes som godt nok til å sette en plante. Utendørs gir de fleste
// telefoner 3–10 meter.
export const PRESIS_GRENSE_M = 15;
// Så lenge venter «Der jeg står» på en presis posisjon før den spør brukeren.
export const MAKS_VENT_MS = 15000;

export function noyaktighetTekst(meter: number): string {
  if (!Number.isFinite(meter) || meter < 0) return "";
  if (meter >= 1000) return `± ${(meter / 1000).toFixed(1).replace(".", ",")} km`;
  return `± ${Math.max(1, Math.round(meter))} m`;
}

export function erPresis(meter: number): boolean {
  return Number.isFinite(meter) && meter <= PRESIS_GRENSE_M;
}

// Hva «Der jeg står» skal gjøre med siste posisjon.
export type Vurdering = "bruk" | "vent" | "usikker";

export function vurder(meter: number | null, ventetMs: number): Vurdering {
  if (meter !== null && erPresis(meter)) return "bruk";
  return ventetMs >= MAKS_VENT_MS ? "usikker" : "vent";
}

// Feilkoder fra GeolocationPositionError: 1 nektet, 2 utilgjengelig, 3 tidsavbrudd.
export function posisjonsFeil(kode: number | null, sikkerTilkobling = true): string {
  if (!sikkerTilkobling) return "Posisjonen virker bare når appen åpnes med https.";
  switch (kode) {
    case 1:
      return "Appen har ikke lov til å bruke posisjonen. Slå det på i innstillingene for nettleseren, og prøv igjen.";
    case 2:
      return "Fant ikke posisjonen. Gå ut under åpen himmel og prøv igjen.";
    case 3:
      return "Det tok for lang tid å finne posisjonen. Prøv igjen.";
    default:
      return "Denne telefonen eller nettleseren gir ikke posisjon.";
  }
}
