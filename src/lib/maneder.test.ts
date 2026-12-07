import { describe, expect, it } from "vitest";
import { iManed, manedsliste, normMnd, periodeTekst, stor, vindu } from "./maneder";

describe("måneder", () => {
  it("normaliserer måned", () => {
    expect(normMnd(5)).toBe(5);
    expect(normMnd("12")).toBe(12);
    expect(normMnd(0)).toBeNull();
    expect(normMnd(13)).toBeNull();
    expect(normMnd(2.5)).toBeNull();
    expect(normMnd(null)).toBeNull();
  });

  it("gir vindu med reserve", () => {
    expect(vindu({ mnd_fra: 4, mnd_til: 5 })).toEqual({ fra: 4, til: 5 });
    expect(vindu({ mnd_fra: 6, mnd_til: null })).toEqual({ fra: 6, til: 6 });
    expect(vindu({ mnd_fra: null, mnd_til: null })).toEqual({ fra: 1, til: 1 });
  });

  it("vet om oppgaven gjelder en måned", () => {
    expect(iManed({ mnd_fra: 4, mnd_til: 5 }, 4)).toBe(true);
    expect(iManed({ mnd_fra: 4, mnd_til: 5 }, 6)).toBe(false);
  });

  it("håndterer perioder over årsskiftet i begge ender", () => {
    const vinter = { mnd_fra: 11, mnd_til: 3 };
    expect([1, 2, 3, 11, 12].every((m) => iManed(vinter, m))).toBe(true);
    expect([4, 5, 6, 7, 8, 9, 10].some((m) => iManed(vinter, m))).toBe(false);
    expect(manedsliste(11, 3)).toEqual([11, 12, 1, 2, 3]);
  });

  it("lager månedsliste og periodetekst", () => {
    expect(manedsliste(6, 6)).toEqual([6]);
    expect(manedsliste(3, 5)).toEqual([3, 4, 5]);
    expect(periodeTekst({ mnd_fra: 4, mnd_til: 4 })).toBe("april");
    expect(periodeTekst({ mnd_fra: 11, mnd_til: 3 })).toBe("november–mars");
  });

  it("skriver stor forbokstav", () => {
    expect(stor(" klatrerose New Dawn ")).toBe("Klatrerose New Dawn");
    expect(stor("ærfugl")).toBe("Ærfugl");
    expect(stor("  ")).toBe("");
  });
});
