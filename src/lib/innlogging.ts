// Ren logikk for husstand og innlogging: validering og feilmeldinger på bokmål.
// Innloggingen er anonym; invitasjonskoden er nøkkelen til husstanden.

// Invitasjonskoden: 6 tegn fra samme alfabet som databasen bruker.
const KODETEGN = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

export function rensInvitasjonskode(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function erGyldigInvitasjonskode(s: string): boolean {
  return KODETEGN.test(rensInvitasjonskode(s));
}

export function rensNavn(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}

// Gjør feilmeldinger fra Supabase forståelige. Meldinger fra databasen
// (husstandsfunksjonene) er allerede på norsk og slippes gjennom.
export function feilmelding(feil: unknown): string {
  const melding = typeof feil === "string" ? feil : (feil as { message?: string } | null)?.message ?? "";
  const m = melding.toLowerCase();

  if (m.includes("anonymous sign-ins are disabled")) {
    return "Innlogging er ikke slått på ennå. Prøv igjen litt senere.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Mange forsøk på kort tid. Vent litt og prøv igjen.";
  }
  if (m.includes("failed to fetch") || m.includes("network")) {
    return "Fikk ikke kontakt. Sjekk nettet og prøv igjen.";
  }
  if (/[æøå]/i.test(melding) || melding.startsWith("Du ") || melding.startsWith("Fant ")) {
    return melding;
  }
  return "Noe gikk galt. Prøv igjen.";
}
