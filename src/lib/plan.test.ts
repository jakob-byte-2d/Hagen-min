import { describe, expect, it } from "vitest";
import { brukteTyper, filtrer, grupperPerType, lagRader, perManed, type PlanPlante } from "./plan";

const o = (tekst: string, mnd_fra: number, mnd_til: number) => ({ tekst, notat: "", mnd_fra, mnd_til });

const PLANTER: PlanPlante[] = [
  { id: "r", navn: "Rododendron", oppgaver: [o("Gjødsle", 4, 5), o("Dekk med granbar", 11, 3)] },
  { id: "h", navn: "Hortensia", oppgaver: [o("Beskjær", 4, 4), o("Dekk basis med løv", 11, 11)] },
  { id: "p", navn: "Pion", oppgaver: [] },
];

describe("plan", () => {
  const rader = lagRader(PLANTER);

  it("lager én rad per oppgave med type", () => {
    expect(rader.length).toBe(4);
    expect(rader.map((r) => r.type.id)).toEqual(["gjodsling", "vinter", "beskjaering", "vinter"]);
  });

  it("fordeler på måneder, også over årsskiftet", () => {
    const m = perManed(rader);
    expect(m[0].map((r) => r.planteNavn)).toEqual(["Rododendron"]); // januar
    expect(m[3].length).toBe(2); // april
    expect(m[5].length).toBe(0); // juni
    expect(m[10].length).toBe(2); // november
  });

  it("grupperer per type med hvert plantenavn én gang", () => {
    const nov = perManed(rader)[10];
    expect(grupperPerType(nov)).toEqual([
      { type: expect.objectContaining({ id: "vinter" }), planter: ["Rododendron", "Hortensia"] },
    ]);
  });

  it("filtrerer på plante og type", () => {
    expect(filtrer(rader, "h", null).length).toBe(2);
    expect(filtrer(rader, null, "vinter").length).toBe(2);
    expect(filtrer(rader, "h", "vinter").length).toBe(1);
    expect(filtrer(rader, null, null).length).toBe(4);
  });

  it("lister bare typer som er i bruk, i fast rekkefølge", () => {
    expect(brukteTyper(rader).map((t) => t.id)).toEqual(["beskjaering", "gjodsling", "vinter"]);
  });
});
