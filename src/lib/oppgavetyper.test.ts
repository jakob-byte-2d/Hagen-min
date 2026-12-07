import { describe, expect, it } from "vitest";
import { typeFor } from "./oppgavetyper";

describe("oppgavetyper", () => {
  it("utleder type fra teksten", () => {
    expect(typeFor({ tekst: "Beskjær ned til friskt vev" }).id).toBe("beskjaering");
    expect(typeFor({ tekst: "Gjødsle med surjordsgjødsel" }).id).toBe("gjodsling");
    expect(typeFor({ tekst: "Vann grundig i tørkeperioder" }).id).toBe("vanning");
    expect(typeFor({ tekst: "Hypp jord over podestedet" }).id).toBe("vinter");
    expect(typeFor({ tekst: "Sett opp støtte tidlig" }).id).toBe("stell");
  });

  it("ser også på notatet", () => {
    expect(typeFor({ tekst: "Sjekk bladene", notat: "Se etter lus" }).id).toBe("plantevern");
  });

  it("gir Annet når ingenting passer", () => {
    expect(typeFor({ tekst: "Ta et bilde" }).id).toBe("annet");
    expect(typeFor({}).id).toBe("annet");
  });
});
