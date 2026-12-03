import { describe, expect, it } from "vitest";
import { byggSokeUrl, stedsnavn, tolkAdresser } from "./adresse";

// Ekte svar fra API-et (forkortet), for en offentlig adresse.
const SVAR = {
  metadata: { treffPerSide: 2, side: 0, totaltAntallTreff: 1 },
  adresser: [
    {
      adressenavn: "Karl Johans gate",
      adressetekst: "Karl Johans gate 1",
      kommunenavn: "OSLO",
      poststed: "OSLO",
      postnummer: "0154",
      representasjonspunkt: { epsg: "EPSG:4258", lat: 59.91137751973457, lon: 10.749403963247154 },
    },
  ],
};

describe("adressesøk", () => {
  it("bygger URL med søk, fuzzy og antall", () => {
    const url = new URL(byggSokeUrl("  Karl  Johans gate 1 ")!);
    expect(url.origin + url.pathname).toBe("https://ws.geonorge.no/adresser/v1/sok");
    expect(url.searchParams.get("sok")).toBe("Karl Johans gate 1");
    expect(url.searchParams.get("fuzzy")).toBe("true");
    expect(url.searchParams.get("treffPerSide")).toBe("5");
  });

  it("søker ikke på for korte tekster", () => {
    expect(byggSokeUrl("ka")).toBeNull();
    expect(byggSokeUrl("   ")).toBeNull();
  });

  it("tolker svaret til tekst og koordinat", () => {
    expect(tolkAdresser(SVAR)).toEqual([
      { tekst: "Karl Johans gate 1, 0154 Oslo", lon: 10.749403963247154, lat: 59.91137751973457 },
    ]);
  });

  it("hopper over adresser uten koordinat og tåler rart svar", () => {
    expect(tolkAdresser({ adresser: [{ adressetekst: "Uten punkt" }] })).toEqual([]);
    expect(tolkAdresser(null)).toEqual([]);
    expect(tolkAdresser({ feil: "x" })).toEqual([]);
  });

  it("skriver stedsnavn med stor forbokstav", () => {
    expect(stedsnavn("OSLO")).toBe("Oslo");
    expect(stedsnavn("NORD-ODAL")).toBe("Nord-Odal");
    expect(stedsnavn("ÅL")).toBe("Ål");
  });
});
