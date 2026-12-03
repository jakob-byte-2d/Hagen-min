import { describe, expect, it } from "vitest";
import { FANER, STARTFANE } from "./faner";

describe("faner", () => {
  it("har fire faner i riktig rekkefølge", () => {
    expect(FANER.map((f) => f.navn)).toEqual(["Legg til", "Planter", "Kart", "Plan"]);
  });

  it("har unike id-er", () => {
    expect(new Set(FANER.map((f) => f.id)).size).toBe(FANER.length);
  });

  it("starter på Planter", () => {
    expect(STARTFANE).toBe("planter");
    expect(FANER.some((f) => f.id === STARTFANE)).toBe(true);
  });
});
