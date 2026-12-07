import { describe, expect, it } from "vitest";
import { BIBLIOTEK, finnIBibliotek, fraBibliotek, wikiUrl } from "./bibliotek";

const navnFor = (s: string) => finnIBibliotek(s)?.navn ?? null;

describe("plantebiblioteket", () => {
  it("har 45 gyldige planter", () => {
    expect(BIBLIOTEK.length).toBe(45);
    for (const b of BIBLIOTEK) {
      expect(b.navn.length).toBeGreaterThan(1);
      expect(Array.isArray(b.alias)).toBe(true);
      for (const o of b.oppgaver) {
        expect(o.mnd_fra).toBeGreaterThanOrEqual(1);
        expect(o.mnd_til).toBeLessThanOrEqual(12);
        expect(["arlig", "manedlig", "ukentlig"]).toContain(o.gjentas);
        expect(o.tekst.length).toBeGreaterThan(2);
      }
    }
  });

  it("finner hver plante på sitt eget navn", () => {
    for (const b of BIBLIOTEK) expect(navnFor(b.navn)).toBe(b.navn);
  });

  it("finner på navn, alias og sortsnavn", () => {
    expect(navnFor("rododendron")).toBe("Rododendron");
    expect(navnFor("Rhododendron")).toBe("Rododendron");
    expect(navnFor("klatrerose New Dawn")).toBe("Klatrerose");
    expect(navnFor("rose")).toBe("Rose");
    expect(navnFor("hortensia")).toBe("Hagehortensia");
    expect(navnFor("Syrinhortensia Limelight")).toBe("Syrinhortensia");
    expect(navnFor("gressplen")).toBe("Plen");
    expect(navnFor("eple")).toBe("Epletre");
    expect(navnFor("epletre Aroma")).toBe("Epletre");
  });

  it("tåler bindestrek, apostrof og mellomrom", () => {
    expect(navnFor("rho-dodendron")).toBe("Rododendron");
    expect(navnFor("klatrerose 'New Dawn'")).toBe("Klatrerose");
    expect(navnFor("syrin hortensia")).toBe("Syrinhortensia");
  });

  it("gir null uten treff", () => {
    expect(navnFor("blodbøkbonsai-xyz")).toBeNull();
    expect(navnFor("ab")).toBeNull();
    expect(navnFor("")).toBeNull();
  });

  it("henter felter og beholder brukerens navn", () => {
    const b = finnIBibliotek("klatrerose new dawn")!;
    const p = fraBibliotek(b, "klatrerose New Dawn");
    expect(p.navn).toBe("Klatrerose New Dawn");
    expect(p.latinsk_navn).toBe("Rosa");
    expect(p.kilde).toBe("bibliotek");
    expect(p.bibliotek_navn).toBe("Klatrerose");
    expect(p.oppgaver.length).toBe(2);
    p.oppgaver[0].tekst = "ENDRET";
    expect(b.oppgaver[0].tekst).not.toBe("ENDRET");
  });
});

describe("Wikipedia-lenke", () => {
  it("bruker biblioteknavnet når det finnes", () => {
    expect(wikiUrl({ navn: "Hortensia Endless Summer", bibliotek_navn: "Hagehortensia" })).toBe(
      "https://no.wikipedia.org/w/index.php?search=Hagehortensia",
    );
  });

  it("faller tilbake på navnet og koder æøå", () => {
    expect(wikiUrl({ navn: "Bøkehekk", bibliotek_navn: null })).toContain(encodeURIComponent("Bøkehekk"));
    expect(wikiUrl(null)).toBe("https://no.wikipedia.org/w/index.php?search=");
  });
});
