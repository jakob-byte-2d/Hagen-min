import { useState, type FormEvent } from "react";
import { BookOpen, Check, Map as KartIkon, MapPin, PenLine, Plus, Save, Search } from "lucide-react";
import { Kort } from "../../komponenter/Kort";
import { Knapp } from "../../komponenter/Knapp";
import { Blomst } from "../../komponenter/Blomst";
import { Medaljong } from "../../komponenter/Medaljong";
import { Feilmelding, Felt, Tekstomrade } from "../../komponenter/Felt";
import { OppgaveListe, SkjotselsRader, WikiLenke } from "../../komponenter/Detaljer";
import { finnIBibliotek } from "../../lib/bibliotek";
import { feilmelding } from "../../lib/innlogging";
import { klargjor, tomtUtkast, utkastFraBibliotek, type PlanteUtkast } from "../../lib/utkast";
import { PlanteSkjema } from "../felles/PlanteSkjema";

type Steg =
  | { steg: "sok" }
  | { steg: "treff"; utkast: PlanteUtkast }
  | { steg: "manuell"; melding: string }
  | { steg: "lagt"; navn: string; id: string };

interface Props {
  lagre: (u: PlanteUtkast) => Promise<void>;
  gaTilPlanter: () => void;
  plasser: (planteId: string) => void;
}

export function LeggTil({ lagre, gaTilPlanter, plasser }: Props) {
  const [tilstand, setTilstand] = useState<Steg>({ steg: "sok" });
  const [navn, setNavn] = useState("");
  const [sted, setSted] = useState("");
  const [feil, setFeil] = useState("");
  const [lagrer, setLagrer] = useState(false);

  function nullstill() {
    setTilstand({ steg: "sok" });
    setNavn("");
    setSted("");
    setFeil("");
  }

  function sok(e: FormEvent) {
    e.preventDefault();
    if (navn.trim().length < 2) {
      setFeil("Skriv inn navnet på planten først.");
      return;
    }
    setFeil("");
    const treff = finnIBibliotek(navn);
    if (treff) setTilstand({ steg: "treff", utkast: utkastFraBibliotek(treff, navn, sted) });
    else setTilstand({ steg: "manuell", melding: "Planten finnes ikke i biblioteket. Legg den inn selv, så er den like fullverdig i hagen." });
  }

  async function lagreUtkast(u: PlanteUtkast) {
    await lagre(u);
    setTilstand({ steg: "lagt", navn: u.navn, id: u.id });
  }

  async function lagreTreff(u: PlanteUtkast) {
    const klar = klargjor(u);
    if ("feil" in klar) return setFeil(klar.feil);
    setLagrer(true);
    setFeil("");
    try {
      await lagreUtkast(klar.utkast);
    } catch (e) {
      setFeil(feilmelding(e));
    } finally {
      setLagrer(false);
    }
  }

  if (tilstand.steg === "lagt") {
    return (
      <Kort className="p-6 text-center">
        <Blomst storrelse={36} className="mx-auto" />
        <h2 className="mt-3 font-serif text-xl text-skog">Lagt i hagen</h2>
        <p className="mt-1 text-sm text-dempet">{tilstand.navn} er lagret, og de andre i husstanden ser den også.</p>
        <div className="mt-4 flex flex-col gap-2">
          <Knapp onClick={() => plasser(tilstand.id)} className="w-full">
            <KartIkon size={16} /> Plasser på kartet
          </Knapp>
          <Knapp variant="sekundar" onClick={gaTilPlanter} className="w-full">
            <Check size={16} /> Se hagen
          </Knapp>
          <Knapp variant="sekundar" onClick={nullstill} className="w-full">
            <Plus size={16} /> Legg til en til
          </Knapp>
        </div>
      </Kort>
    );
  }

  if (tilstand.steg === "manuell") {
    return (
      <Kort className="p-4">
        <div className="mb-3 flex items-center gap-2">
          <PenLine size={18} className="text-mose" />
          <h2 className="font-serif text-lg text-skog">Legg inn planten selv</h2>
        </div>
        {tilstand.melding && (
          <p className="mb-3 rounded-xl bg-papir px-3 py-2 text-sm leading-relaxed text-dempet">{tilstand.melding}</p>
        )}
        <PlanteSkjema
          start={tomtUtkast(navn, sted)}
          knappetekst="Legg i hagen"
          vedLagre={lagreUtkast}
          vedAvbryt={() => setTilstand({ steg: "sok" })}
        />
      </Kort>
    );
  }

  if (tilstand.steg === "treff") {
    const u = tilstand.utkast;
    const settU = (endring: Partial<PlanteUtkast>) => setTilstand({ steg: "treff", utkast: { ...u, ...endring } });
    return (
      <div className="space-y-4">
        <Kort className="overflow-hidden">
          <div className="flex items-start gap-3 p-4">
            <Medaljong farge={u.farge} storrelse="h-16 w-16" blomst={30} />
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-2xl leading-tight text-skog">{u.navn}</h2>
              {u.latinsk_navn && <div className="font-serif text-sm text-bark italic">{u.latinsk_navn}</div>}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-papir px-2.5 py-1 text-xs font-medium text-skog">
                  <BookOpen size={11} /> Fra plantebiblioteket
                </span>
                {u.sted && (
                  <span className="inline-flex items-center gap-1 text-xs text-dempet">
                    <MapPin size={12} /> {u.sted}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="px-4 pb-2">
            <SkjotselsRader p={u} />
            <div className="border-t border-kant pt-1">
              <WikiLenke plante={u} />
            </div>
          </div>
        </Kort>

        <Kort className="p-4">
          <h3 className="font-serif text-lg text-skog">{u.oppgaver.length === 0 ? "Ingen faste oppgaver" : "Minimum skjøtsel"}</h3>
          {u.oppgaver.length === 0 ? (
            <p className="mt-1 text-sm leading-relaxed text-dempet">
              Denne planten klarer seg uten fast stell. Den dukker likevel opp i registeret.
            </p>
          ) : (
            <div className="mt-2">
              <OppgaveListe oppgaver={u.oppgaver} store />
            </div>
          )}
        </Kort>

        <Kort className="p-4">
          <div className="space-y-3">
            <Felt etikett="Plantedato (valgfritt)" verdi={u.plantedato} sett={(v) => settU({ plantedato: v })} type="date" />
            <Tekstomrade
              etikett="Notater (valgfritt)"
              verdi={u.notater}
              sett={(v) => settU({ notater: v })}
              rader={2}
              plassholder="Kjøpt på hagesenteret, gave fra mor …"
            />
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <Feilmelding>{feil}</Feilmelding>
            <Knapp onClick={() => lagreTreff(u)} disabled={lagrer} className="w-full">
              <Save size={16} /> {lagrer ? "Lagrer …" : "Legg i hagen"}
            </Knapp>
            <Knapp variant="sekundar" onClick={nullstill} className="w-full">
              Forkast
            </Knapp>
          </div>
        </Kort>
      </div>
    );
  }

  return (
    <Kort className="p-4">
      <h2 className="font-serif text-xl text-skog">Ny plante</h2>
      <p className="mt-1 text-sm leading-relaxed text-dempet">
        Skriv navnet på planten. Vanlige norske hageplanter finnes i plantebiblioteket og gir skjøtselsplan med en gang.
        Finnes den ikke der, legger du den inn selv.
      </p>
      <form onSubmit={sok} className="mt-4 space-y-3">
        <Felt etikett="Navn på planten" verdi={navn} sett={setNavn} placeholder="F.eks. rododendron eller klatrerose New Dawn" />
        <Felt etikett="Sted i hagen (valgfritt)" verdi={sted} sett={setSted} placeholder="Vestvegg, staudebed, ved trappa" />
        <Feilmelding>{feil}</Feilmelding>
        <Knapp type="submit" className="w-full">
          <Search size={16} /> Finn skjøtselsplan
        </Knapp>
      </form>
      <button
        type="button"
        onClick={() => {
          setFeil("");
          setTilstand({ steg: "manuell", melding: "" });
        }}
        className="mt-2 block min-h-11 w-full text-center text-sm text-dempet underline"
      >
        …eller legg inn planten selv
      </button>
    </Kort>
  );
}
