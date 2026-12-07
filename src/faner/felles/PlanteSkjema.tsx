import { useState, type FormEvent, type ReactNode } from "react";
import { ChevronDown, Save } from "lucide-react";
import { Knapp } from "../../komponenter/Knapp";
import { Feilmelding, Felt, Tekstomrade } from "../../komponenter/Felt";
import { FargeVelger } from "../../komponenter/FargeVelger";
import { feilmelding } from "../../lib/innlogging";
import { klargjor, RAD_FELTER, type PlanteUtkast } from "../../lib/utkast";
import { OppgaveBygger } from "./OppgaveBygger";

interface Props {
  start: PlanteUtkast;
  knappetekst: string;
  vedLagre: (u: PlanteUtkast) => Promise<void>;
  vedAvbryt: () => void;
  ekstra?: ReactNode; // f.eks. sletteknapp under skjemaet
}

// Felles skjema for å legge inn en plante selv og for å redigere en plante.
export function PlanteSkjema({ start, knappetekst, vedLagre, vedAvbryt, ekstra }: Props) {
  const [u, setU] = useState(start);
  const [visRad, setVisRad] = useState(false);
  const [lagrer, setLagrer] = useState(false);
  const [feil, setFeil] = useState("");

  const sett = <K extends keyof PlanteUtkast>(felt: K) => (v: PlanteUtkast[K]) => setU((x) => ({ ...x, [felt]: v }));

  async function send(e: FormEvent) {
    e.preventDefault();
    const klar = klargjor(u);
    if ("feil" in klar) {
      setFeil(klar.feil);
      return;
    }
    setLagrer(true);
    setFeil("");
    try {
      await vedLagre(klar.utkast);
    } catch (err) {
      setFeil(`${feilmelding(err)} Det du har skrevet, er ikke borte.`);
    } finally {
      setLagrer(false);
    }
  }

  const antallRad = RAD_FELTER.filter(([f]) => u[f]).length;

  return (
    <form onSubmit={send} className="space-y-3">
      <Felt etikett="Navn" verdi={u.navn} sett={sett("navn")} placeholder="F.eks. krypmispel" maxLength={120} />
      <Felt etikett="Latinsk navn (valgfritt)" verdi={u.latinsk_navn} sett={sett("latinsk_navn")} />
      <Felt etikett="Sted i hagen (valgfritt)" verdi={u.sted} sett={sett("sted")} placeholder="Vestvegg, staudebed" />
      <Felt etikett="Plantedato (valgfritt)" verdi={u.plantedato} sett={sett("plantedato")} type="date" />
      <Tekstomrade etikett="Notater (valgfritt)" verdi={u.notater} sett={sett("notater")} rader={2} />
      <FargeVelger verdi={u.farge} sett={sett("farge")} />
      <OppgaveBygger oppgaver={u.oppgaver} sett={sett("oppgaver")} />

      <div className="rounded-xl border border-kant">
        <button
          type="button"
          onClick={() => setVisRad(!visRad)}
          aria-expanded={visRad}
          className="flex min-h-11 w-full items-center justify-between px-3 text-left text-sm text-skog"
        >
          <span>
            Skjøtselsråd <span className="text-dempet">({antallRad > 0 ? `${antallRad} utfylt` : "valgfritt"})</span>
          </span>
          <ChevronDown size={16} className={visRad ? "rotate-180" : ""} />
        </button>
        {visRad && (
          <div className="space-y-3 border-t border-kant p-3">
            {RAD_FELTER.map(([felt, tittel]) => (
              <Felt key={felt} etikett={tittel} verdi={u[felt]} sett={sett(felt)} />
            ))}
          </div>
        )}
      </div>

      <Feilmelding>{feil}</Feilmelding>

      <div className="flex flex-col gap-2 pt-1">
        <Knapp type="submit" disabled={lagrer} className="w-full">
          <Save size={16} /> {lagrer ? "Lagrer …" : knappetekst}
        </Knapp>
        <Knapp variant="sekundar" onClick={vedAvbryt} className="w-full">
          Avbryt
        </Knapp>
        {ekstra}
      </div>
    </form>
  );
}
