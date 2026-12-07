import { describe, expect, it } from "vitest";
import { finnIBibliotek } from "./bibliotek";
import { klargjor, nyOppgave, tomtUtkast, utkastFraBibliotek, utkastFraPlante } from "./utkast";

describe("utkast", () => {
  it("lager tomt utkast med navn og sted", () => {
    const u = tomtUtkast("krypmispel", " vestvegg ");
    expect(u.erNy).toBe(true);
    expect(u.navn).toBe("Krypmispel");
    expect(u.sted).toBe("vestvegg");
    expect(u.kilde).toBe("manuell");
    expect(u.farge).toBe("#A25F6B");
  });

  it("henter fra biblioteket med nye oppgave-id-er", () => {
    const b = finnIBibliotek("rose")!;
    const u = utkastFraBibliotek(b, "rose Westerland", "bedet");
    expect(u.navn).toBe("Rose Westerland");
    expect(u.kilde).toBe("bibliotek");
    expect(u.bibliotek_navn).toBe("Rose");
    expect(u.oppgaver.length).toBe(b.oppgaver.length);
    expect(new Set(u.oppgaver.map((o) => o.id)).size).toBe(u.oppgaver.length);
  });

  it("gjør en lagret plante om til utkast", () => {
    const u = utkastFraPlante({
      ...tomtUtkast("Pion"),
      plantedato: null,
      kilde: "ai",
      oppgaver: [{ id: "o1", tekst: "Skjær ned", mnd_fra: 10, mnd_til: 10, gjentas: "rart", notat: "" }],
    });
    expect(u.erNy).toBe(false);
    expect(u.plantedato).toBe("");
    expect(u.kilde).toBe("manuell");
    expect(u.oppgaver[0].gjentas).toBe("arlig");
  });

  it("krever navn og renser før lagring", () => {
    expect(klargjor(tomtUtkast("   "))).toEqual({ feil: "Planten trenger et navn." });
    const u = { ...tomtUtkast("  Syrin   hvit "), sted: " ved trappa ", oppgaver: [{ ...nyOppgave(), tekst: "  Tynn ut " }, nyOppgave()] };
    const r = klargjor(u);
    expect("utkast" in r && r.utkast.navn).toBe("Syrin hvit");
    expect("utkast" in r && r.utkast.sted).toBe("ved trappa");
    expect("utkast" in r && r.utkast.oppgaver.map((o) => o.tekst)).toEqual(["Tynn ut"]);
  });

  it("avviser ugyldig plantedato", () => {
    expect(klargjor({ ...tomtUtkast("Syrin"), plantedato: "12.05.2024" })).toEqual({ feil: "Plantedatoen er ugyldig." });
  });
});
