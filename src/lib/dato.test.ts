import { describe, expect, it } from "vitest";
import { datoKort, klokkeTid, plantedatoTekst } from "./dato";

const NA = new Date(2026, 11, 7, 20, 0); // 7. des 2026 kl. 20:00, lokal tid

describe("dato", () => {
  it("skriver kort dato", () => {
    expect(datoKort(new Date(2026, 11, 3, 10).toISOString())).toBe("3. des");
    expect(datoKort("")).toBe("");
    expect(datoKort("tull")).toBe("");
  });

  it("skriver klokkeslett relativt til i dag", () => {
    expect(klokkeTid(new Date(2026, 11, 7, 14, 32).toISOString(), NA)).toBe("i dag 14:32");
    expect(klokkeTid(new Date(2026, 11, 6, 9, 5).toISOString(), NA)).toBe("i går 09:05");
    expect(klokkeTid(new Date(2026, 0, 12, 8, 7).toISOString(), NA)).toBe("12. jan 08:07");
    expect(klokkeTid(null, NA)).toBe("");
  });

  it("skriver plantedato uten å forskyve dagen", () => {
    expect(plantedatoTekst("2024-05-12")).toBe("12. mai 2024");
    expect(plantedatoTekst("2024-01-01")).toBe("1. januar 2024");
    expect(plantedatoTekst(null)).toBe("");
    expect(plantedatoTekst("2024-13-01")).toBe("");
  });
});
