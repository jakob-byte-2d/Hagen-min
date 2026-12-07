import { Plus, X } from "lucide-react";
import { Etikett, Valg } from "../../komponenter/Felt";
import { GJENTAS_TEKST, MANEDER, stor, type Gjentas } from "../../lib/maneder";
import { nyOppgave, type OppgaveUtkast } from "../../lib/utkast";

const MANEDSVALG = MANEDER.map((m, i) => ({ verdi: String(i + 1), tekst: stor(m) }));
const GJENTASVALG = (Object.keys(GJENTAS_TEKST) as Gjentas[]).map((g) => ({ verdi: g, tekst: GJENTAS_TEKST[g] }));

const FELT = "w-full rounded-xl border border-kant bg-white px-3 py-2 text-base text-tekst outline-none focus:border-mose";

export function OppgaveBygger({ oppgaver, sett }: { oppgaver: OppgaveUtkast[]; sett: (o: OppgaveUtkast[]) => void }) {
  const endre = (i: number, endring: Partial<OppgaveUtkast>) =>
    sett(oppgaver.map((o, k) => (k === i ? { ...o, ...endring } : o)));

  return (
    <div>
      <Etikett>Oppgaver</Etikett>
      {oppgaver.length === 0 && (
        <p className="mb-2 text-sm text-dempet">Ingen faste oppgaver. Legg bare inn stell planten tar skade av å ikke få.</p>
      )}
      <div className="space-y-2">
        {oppgaver.map((o, i) => (
          <div key={o.id} className="space-y-2 rounded-xl border border-kant p-3">
            <div className="flex items-center gap-2">
              <input
                value={o.tekst}
                onChange={(e) => endre(i, { tekst: e.target.value })}
                placeholder="F.eks. «Beskjær» eller «Gjødsle»"
                aria-label="Oppgave"
                maxLength={200}
                className={FELT}
              />
              <button
                type="button"
                onClick={() => sett(oppgaver.filter((_, k) => k !== i))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-varsel"
                aria-label="Fjern oppgaven"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-dempet">
              <Valg liten verdi={String(o.mnd_fra)} sett={(v) => endre(i, { mnd_fra: Number(v) })} valg={MANEDSVALG} aria-label="Fra måned" />
              <span>til</span>
              <Valg liten verdi={String(o.mnd_til)} sett={(v) => endre(i, { mnd_til: Number(v) })} valg={MANEDSVALG} aria-label="Til måned" />
              <Valg liten verdi={o.gjentas} sett={(v) => endre(i, { gjentas: v as Gjentas })} valg={GJENTASVALG} aria-label="Gjentas" />
            </div>
            <input
              value={o.notat}
              onChange={(e) => endre(i, { notat: e.target.value })}
              placeholder="Notat (valgfritt)"
              aria-label="Notat"
              className={FELT}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => sett([...oppgaver, nyOppgave()])}
        className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm text-skog"
      >
        <Plus size={14} /> Legg til oppgave
      </button>
    </div>
  );
}
