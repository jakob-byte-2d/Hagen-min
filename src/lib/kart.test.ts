import { describe, expect, it } from "vitest";
import { erEndret, naermeste, punktTekst, rundAv, tell, tellerTekst, uplassertTekst, utstrekning, vekslePunkt } from "./kart";

describe("tellere", () => {
  it("teller punkter med riktig bøyning", () => {
    expect(punktTekst(0)).toBe("Ingen punkter");
    expect(punktTekst(1)).toBe("1 punkt");
    expect(punktTekst(3)).toBe("3 punkter");
  });

  it("teller plasserte og uplasserte planter", () => {
    const t = tell([{ punkter: [1, 2] }, { punkter: [] }, { punkter: [1] }, { punkter: [] }, { punkter: [] }]);
    expect(t).toEqual({ plassert: 2, punkter: 3, uplassert: 3 });
    expect(tellerTekst(t)).toBe("2 planter plassert · 3 punkter");
    expect(tellerTekst({ plassert: 1, punkter: 1, uplassert: 0 })).toBe("1 plante plassert · 1 punkt");
    expect(tellerTekst({ plassert: 0, punkter: 0, uplassert: 4 })).toBe("0 planter plassert · ingen punkter");
  });

  it("skriver uplasserte planter", () => {
    expect(uplassertTekst(0)).toBe("");
    expect(uplassertTekst(1)).toBe("1 plante er ikke plassert ennå");
    expect(uplassertTekst(3)).toBe("3 planter er ikke plassert ennå");
  });
});

describe("treff på punkter", () => {
  const punkter = [
    { id: "a", x: 100, y: 100 },
    { id: "b", x: 110, y: 100 },
    { id: "c", x: 300, y: 300 },
  ];

  it("velger nærmeste innenfor grensen", () => {
    expect(naermeste(punkter, 108, 101, 20)?.id).toBe("b");
    expect(naermeste(punkter, 101, 99, 20)?.id).toBe("a");
  });

  it("gir null når ingen er nær nok", () => {
    expect(naermeste(punkter, 200, 200, 20)).toBeNull();
    expect(naermeste([], 0, 0, 20)).toBeNull();
  });

  it("tar med punkter akkurat på grensen", () => {
    expect(naermeste(punkter, 300, 320, 20)?.id).toBe("c");
  });
});

describe("plasseringsmodus", () => {
  const start = [
    { id: "1", lon: 10.75, lat: 59.95 },
    { id: "2", lon: 10.7501, lat: 59.9501 },
  ];

  it("legger til et punkt når trykket ikke traff", () => {
    const ny = vekslePunkt(start, { lon: 10.123456789, lat: 59.987654321 }, null, "3");
    expect(ny).toHaveLength(3);
    expect(ny[2]).toEqual({ id: "3", lon: 10.1234568, lat: 59.9876543 });
    expect(start).toHaveLength(2);
  });

  it("fjerner punktet som ble truffet", () => {
    expect(vekslePunkt(start, { lon: 0, lat: 0 }, "1", "3").map((p) => p.id)).toEqual(["2"]);
  });

  it("legger til når treffet ikke er et av plantens egne punkter", () => {
    expect(vekslePunkt(start, { lon: 1, lat: 2 }, "fremmed", "3")).toHaveLength(3);
  });

  it("ser om noe er endret", () => {
    expect(erEndret(start, [...start])).toBe(false);
    expect(erEndret(start, start.slice(0, 1))).toBe(true);
    expect(erEndret(start, [start[0], { id: "9", lon: 1, lat: 1 }])).toBe(true);
  });
});

describe("koordinater", () => {
  it("runder av til 7 desimaler", () => {
    expect(rundAv(10.123456789)).toBe(10.1234568);
    expect(rundAv(-0.00000004)).toBe(-0);
  });

  it("finner utstrekningen rundt punktene", () => {
    expect(utstrekning([])).toBeNull();
    expect(
      utstrekning([
        { lon: 10.7, lat: 59.9 },
        { lon: 10.8, lat: 59.95 },
        { lon: 10.75, lat: 59.92 },
      ]),
    ).toEqual([10.7, 59.9, 10.8, 59.95]);
  });
});
