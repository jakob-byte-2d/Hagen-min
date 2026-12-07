import { PLANTEFARGER } from "../kart/farger";
import { Etikett } from "./Felt";

const NAVN: Record<string, string> = {
  "#FFFFFF": "hvit",
  "#B08A3E": "oker",
  "#A25F6B": "rosa",
  "#C0392B": "rød",
  "#2E6FA8": "blå",
  "#7D4FA0": "lilla",
  "#2F9E93": "turkis",
  "#DD7A2E": "oransje",
};

export function FargeVelger({ verdi, sett }: { verdi: string; sett: (f: string) => void }) {
  return (
    <div>
      <Etikett>Farge</Etikett>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Farge">
        {PLANTEFARGER.map((f) => {
          const valgt = f.toLowerCase() === verdi.toLowerCase();
          return (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={valgt}
              aria-label={NAVN[f]}
              onClick={() => sett(f)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 bg-white ${
                valgt ? "border-skog" : "border-kant"
              }`}
            >
              <span className="h-6 w-6 rounded-full border border-tekst/30" style={{ background: f }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
