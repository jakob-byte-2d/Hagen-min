import { describe, expect, it } from "vitest";
import { MAKS_VENT_MS, erPresis, noyaktighetTekst, posisjonsFeil, vurder } from "./posisjon";

describe("nøyaktighet", () => {
  it("skriver meter og kilometer", () => {
    expect(noyaktighetTekst(6.4)).toBe("± 6 m");
    expect(noyaktighetTekst(0.2)).toBe("± 1 m");
    expect(noyaktighetTekst(1234)).toBe("± 1,2 km");
    expect(noyaktighetTekst(Number.NaN)).toBe("");
  });

  it("regner 15 meter eller bedre som presist", () => {
    expect(erPresis(5)).toBe(true);
    expect(erPresis(15)).toBe(true);
    expect(erPresis(15.1)).toBe(false);
    expect(erPresis(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe("«Der jeg står»", () => {
  it("bruker en presis posisjon med en gang", () => {
    expect(vurder(4, 0)).toBe("bruk");
  });

  it("venter på bedre posisjon en stund", () => {
    expect(vurder(null, 1000)).toBe("vent");
    expect(vurder(60, MAKS_VENT_MS - 1)).toBe("vent");
  });

  it("gir beskjed når posisjonen er usikker for lenge", () => {
    expect(vurder(60, MAKS_VENT_MS)).toBe("usikker");
    expect(vurder(null, MAKS_VENT_MS + 1)).toBe("usikker");
  });
});

describe("feilmeldinger", () => {
  it("forklarer hver feilkode på norsk", () => {
    expect(posisjonsFeil(1)).toMatch(/ikke lov/);
    expect(posisjonsFeil(2)).toMatch(/Fant ikke/);
    expect(posisjonsFeil(3)).toMatch(/for lang tid/);
    expect(posisjonsFeil(null)).toMatch(/gir ikke posisjon/);
  });

  it("sier fra når tilkoblingen ikke er sikker", () => {
    expect(posisjonsFeil(1, false)).toMatch(/https/);
  });
});
