import { describe, expect, it } from "vitest";
import { erGyldigInvitasjonskode, feilmelding, rensInvitasjonskode, rensNavn } from "./innlogging";

describe("invitasjonskode", () => {
  it("gjør om til store bokstaver og fjerner rusk", () => {
    expect(rensInvitasjonskode(" ab-c2 3d ")).toBe("ABC23D");
    expect(rensInvitasjonskode("ABCDEFGH")).toBe("ABCDEF");
  });

  it("godtar bare tegnene databasen bruker", () => {
    expect(erGyldigInvitasjonskode("abc23d")).toBe(true);
    expect(erGyldigInvitasjonskode("ABC10O")).toBe(false); // 1, 0 og O brukes ikke
    expect(erGyldigInvitasjonskode("ABC")).toBe(false);
  });
});

describe("navn", () => {
  it("fjerner ekstra mellomrom", () => {
    expect(rensNavn("  Kari   Nordmann ")).toBe("Kari Nordmann");
  });
});

describe("feilmeldinger", () => {
  it("oversetter vanlige feil", () => {
    expect(feilmelding({ message: "Anonymous sign-ins are disabled" })).toMatch(/ikke slått på/);
    expect(feilmelding({ message: "Request rate limit reached" })).toMatch(/Vent litt/);
    expect(feilmelding(new TypeError("Failed to fetch"))).toMatch(/Sjekk nettet/);
  });

  it("slipper gjennom norske meldinger fra databasen", () => {
    expect(feilmelding({ message: "Du er allerede med i en husstand." })).toBe("Du er allerede med i en husstand.");
    expect(feilmelding({ message: "For mange feil forsøk. Vent en time og prøv igjen." })).toBe(
      "For mange feil forsøk. Vent en time og prøv igjen.",
    );
  });

  it("har en reserve for ukjente feil", () => {
    expect(feilmelding({ message: "Something weird" })).toBe("Noe gikk galt. Prøv igjen.");
    expect(feilmelding(null)).toBe("Noe gikk galt. Prøv igjen.");
  });
});
