import { describe, expect, it } from "vitest";
import { historikkTekst, lagringsTekst, sokPlanter } from "./planter";

const navn: Record<string, string> = { a: "Jakob", b: "Kirsten" };
const navnFor = (id: string | null) => (id ? navn[id] : undefined);

const p = (over: Partial<{ navn: string; latinsk_navn: string; sted: string; notater: string }>) => ({
  navn: "",
  latinsk_navn: "",
  sted: "",
  notater: "",
  ...over,
});

describe("søk", () => {
  const planter = [p({ navn: "Rododendron", sted: "vestvegg" }), p({ navn: "Syrin", notater: "Gave fra mor" }), p({ navn: "Klatrerose", latinsk_navn: "Rosa" })];

  it("søker i navn, latinsk navn, sted og notater", () => {
    expect(sokPlanter(planter, "vest").map((x) => x.navn)).toEqual(["Rododendron"]);
    expect(sokPlanter(planter, "MOR").map((x) => x.navn)).toEqual(["Syrin"]);
    expect(sokPlanter(planter, "rosa").map((x) => x.navn)).toEqual(["Klatrerose"]);
  });

  it("viser alle ved tomt søk", () => {
    expect(sokPlanter(planter, "  ").length).toBe(3);
  });
});

describe("historikk", () => {
  it("viser hvem som la til, og hvem som endret sist hvis det er en annen", () => {
    const iso = new Date(2026, 11, 3, 12).toISOString();
    expect(historikkTekst({ opprettet_av: "a", endret_av: "a", endret_tid: iso }, navnFor)).toBe("Lagt til av Jakob");
    expect(historikkTekst({ opprettet_av: "a", endret_av: "b", endret_tid: iso }, navnFor)).toBe(
      "Lagt til av Jakob · sist endret av Kirsten 3. des",
    );
  });

  it("utelater medlemmer som er fjernet", () => {
    const iso = new Date(2026, 11, 3, 12).toISOString();
    expect(historikkTekst({ opprettet_av: "x", endret_av: "b", endret_tid: iso }, navnFor)).toBe("Sist endret av Kirsten 3. des");
    expect(historikkTekst({ opprettet_av: null, endret_av: null, endret_tid: iso }, navnFor)).toBe("");
  });
});

describe("lagringsstatus", () => {
  const NA = new Date(2026, 11, 7, 20, 0);
  const planter = [
    { opprettet_av: "a", endret_av: "a", endret_tid: new Date(2026, 11, 7, 9, 0).toISOString() },
    { opprettet_av: "a", endret_av: "b", endret_tid: new Date(2026, 11, 7, 14, 32).toISOString() },
  ];

  it("viser siste endring i hagen", () => {
    expect(lagringsTekst({ status: "hvile" }, planter, navnFor, NA)).toBe("Sist lagret i dag 14:32 av Kirsten");
  });

  it("viser lagring og feil", () => {
    expect(lagringsTekst({ status: "lagrer" }, planter, navnFor, NA)).toBe("Lagrer …");
    expect(lagringsTekst({ status: "feil" }, planter, navnFor, NA)).toBe("Fikk ikke lagret");
  });

  it("er tom når hagen er tom", () => {
    expect(lagringsTekst({ status: "hvile" }, [], navnFor, NA)).toBe("");
  });
});
