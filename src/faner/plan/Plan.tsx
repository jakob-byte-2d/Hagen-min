import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Kort } from "../../komponenter/Kort";
import { Knapp } from "../../komponenter/Knapp";
import { Blomst } from "../../komponenter/Blomst";
import { Valg } from "../../komponenter/Felt";
import { OppgaveIkon } from "../../komponenter/OppgaveIkon";
import { MANED_KORT, MANEDER } from "../../lib/maneder";
import { brukteTyper, filtrer, grupperPerType, lagRader, perManed, type PlanRad } from "../../lib/plan";
import type { TypeId } from "../../lib/oppgavetyper";
import type { Plante } from "../../data/planter";
import { Laster } from "../planter/Planter";

interface Props {
  planter: Plante[];
  laster: boolean;
  gaTilLeggTil: () => void;
}

export function Plan({ planter, laster, gaTilLeggTil }: Props) {
  const [planteId, setPlanteId] = useState("");
  const [typeId, setTypeId] = useState("");
  const [fokus, setFokus] = useState<number | null>(null);

  const rader = useMemo(() => lagRader(planter), [planter]);
  const filtrert = useMemo(() => filtrer(rader, planteId || null, (typeId || null) as TypeId | null), [rader, planteId, typeId]);
  const maneder = useMemo(() => perManed(filtrert), [filtrert]);
  const typer = useMemo(() => brukteTyper(rader), [rader]);

  if (laster) return <Laster tekst="Setter opp hageåret …" />;

  if (planter.length === 0) {
    return (
      <Kort className="p-6 text-center">
        <Blomst storrelse={36} className="mx-auto" />
        <h2 className="mt-3 font-serif text-xl text-skog">Ingen oppgaver ennå</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-dempet">
          Planen fylles av plantene dere legger til. Start med én, så har dere et hageår.
        </p>
        <Knapp onClick={gaTilLeggTil} className="mt-4">
          <Plus size={16} /> Legg til en plante
        </Knapp>
      </Kort>
    );
  }

  const naa = new Date().getMonth() + 1;
  const synlige = fokus ? [fokus] : Array.from({ length: 12 }, (_, i) => i + 1);
  const filtrerer = planteId || typeId || fokus;

  return (
    <div className="space-y-4">
      <Kort className="p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl text-skog">Hageåret</h2>
          <span className="font-mono text-xs tracking-widest text-dempet uppercase">{filtrert.length} oppgaver</span>
        </div>

        <div className="mt-3">
          <Aarsstripe maneder={maneder} aktiv={fokus} velg={setFokus} naa={naa} />
        </div>

        <div className="mt-4 space-y-2">
          <Valg
            etikett="Plante"
            verdi={planteId}
            sett={setPlanteId}
            valg={[{ verdi: "", tekst: "Alle planter" }, ...planter.map((p) => ({ verdi: p.id, tekst: p.navn }))]}
          />
          <Valg
            etikett="Oppgavetype"
            verdi={typeId}
            sett={setTypeId}
            valg={[{ verdi: "", tekst: "Alle typer" }, ...typer.map((t) => ({ verdi: t.id, tekst: t.navn }))]}
          />
        </div>

        {filtrerer && (
          <Knapp
            variant="sekundar"
            className="mt-3 w-full"
            onClick={() => {
              setPlanteId("");
              setTypeId("");
              setFokus(null);
            }}
          >
            Nullstill filtre
          </Knapp>
        )}
      </Kort>

      <div className="space-y-3">
        {synlige.map((m) => (
          <Manedskort key={m} maned={m} rader={maneder[m - 1]} erNaa={m === naa} />
        ))}
      </div>
    </div>
  );
}

function Aarsstripe({
  maneder,
  aktiv,
  velg,
  naa,
}: {
  maneder: PlanRad[][];
  aktiv: number | null;
  velg: (m: number | null) => void;
  naa: number;
}) {
  const maks = Math.max(1, ...maneder.map((m) => m.length));
  return (
    <div className="grid grid-cols-12 gap-1">
      {maneder.map((oppg, i) => {
        const m = i + 1;
        const valgt = aktiv === m;
        return (
          <button
            key={m}
            type="button"
            onClick={() => velg(valgt ? null : m)}
            aria-pressed={valgt}
            aria-label={`${MANEDER[i]}: ${oppg.length} oppgaver`}
            className={`flex min-h-11 flex-col items-center justify-end gap-1 rounded-lg pt-1 pb-1 ${valgt ? "bg-papir" : ""}`}
          >
            {m === naa ? <Blomst storrelse={11} farge="var(--color-oker)" senter="var(--color-skog)" /> : <div className="h-[11px]" />}
            <div
              className={`w-full rounded-sm ${oppg.length ? (valgt ? "bg-skog" : "bg-mose") : "bg-kant"}`}
              style={{ height: `${Math.max(3, Math.round((oppg.length / maks) * 26))}px` }}
            />
            <span className="font-mono text-[10px] text-dempet uppercase">{MANED_KORT[i].slice(0, 1)}</span>
          </button>
        );
      })}
    </div>
  );
}

function Manedskort({ maned, rader, erNaa }: { maned: number; rader: PlanRad[]; erNaa: boolean }) {
  const grupper = grupperPerType(rader);
  return (
    <Kort className={`p-3 ${erNaa ? "border-oker" : ""}`}>
      <div className="flex items-baseline gap-2">
        <span className={`font-mono text-xs ${erNaa ? "text-oker" : "text-bark"}`}>{String(maned).padStart(2, "0")}</span>
        <h3 className="font-serif text-lg text-skog capitalize">{MANEDER[maned - 1]}</h3>
        {rader.length > 0 && <span className="ml-auto font-mono text-xs text-dempet">{rader.length}</span>}
      </div>
      {grupper.length === 0 ? (
        <div className="py-1.5 text-sm text-dempet">Ingen oppgaver.</div>
      ) : (
        <div className="mt-2 space-y-1.5">
          {grupper.map((g) => (
            <div key={g.type.id} className="flex gap-2.5">
              <OppgaveIkon type={g.type.id} className="mt-1" />
              <div className="min-w-0 text-sm leading-relaxed text-tekst">
                <span className="font-medium">{g.type.navn}:</span> <span className="text-dempet">{g.planter.join(", ")}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Kort>
  );
}
