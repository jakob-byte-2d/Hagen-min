import { useState } from "react";
import { KeyRound, MapPin, X } from "lucide-react";
import { Knapp } from "../../komponenter/Knapp";
import { Etikett, Feilmelding, Felt } from "../../komponenter/Felt";
import { endreVisningsnavn, fjernMedlem, nyInvitasjonskode, type MinHusstand } from "../../data/husstand";
import { feilmelding, rensNavn } from "../../lib/innlogging";

interface Props {
  min: MinHusstand;
  oppdater: () => Promise<void>;
  lukk: () => void;
}

// Husstanden: medlemmer, invitasjonskode og eget visningsnavn.
export function HusstandSide({ min, oppdater, lukk }: Props) {
  const { husstand, medlemmer, meg } = min;
  const [navn, setNavn] = useState(meg.visningsnavn);
  const [laster, setLaster] = useState(false);
  const [feil, setFeil] = useState("");
  const [bekreftKode, setBekreftKode] = useState(false);
  const [fjerner, setFjerner] = useState<string | null>(null);

  async function utfor(handling: () => Promise<unknown>) {
    setLaster(true);
    setFeil("");
    try {
      await handling();
      await oppdater();
    } catch (e) {
      setFeil(feilmelding(e));
    } finally {
      setLaster(false);
    }
  }

  const navnEndret = rensNavn(navn) !== meg.visningsnavn && rensNavn(navn).length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-tekst/45" onClick={lukk}>
      <div
        className="max-h-full w-full max-w-md overflow-y-auto rounded-t-3xl bg-kort"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Husstanden"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-kant bg-kort px-4 py-3">
          <h2 className="font-serif text-lg text-skog">{husstand.navn}</h2>
          <button type="button" onClick={lukk} className="rounded-full p-2 text-dempet" aria-label="Lukk">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5 p-4 pb-8">
          {husstand.adresse && (
            <p className="flex items-center gap-1.5 text-sm text-dempet">
              <MapPin size={14} className="shrink-0" /> {husstand.adresse}
            </p>
          )}

          <section>
            <Etikett>Invitasjonskode</Etikett>
            <div className="rounded-2xl border border-kant bg-white p-4 text-center">
              <div className="font-mono text-3xl font-bold tracking-[0.3em] text-skog">{husstand.invitasjonskode}</div>
            </div>
            <p className="mt-2 flex gap-2 text-xs leading-relaxed text-dempet">
              <KeyRound size={14} className="mt-0.5 shrink-0" />
              <span>
                Koden er nøkkelen til hagen. Del den med dem som skal være med, og ta vare på den selv – med den kommer
                du inn igjen fra en ny telefon.
              </span>
            </p>
            {bekreftKode ? (
              <div className="mt-2 space-y-2 rounded-xl border border-varsel-kant p-3">
                <p className="text-sm text-tekst">Den gamle koden slutter å virke for nye som vil bli med. Fortsette?</p>
                <div className="flex gap-2">
                  <Knapp
                    variant="fare"
                    disabled={laster}
                    className="flex-1"
                    onClick={() => utfor(() => nyInvitasjonskode(husstand.id)).then(() => setBekreftKode(false))}
                  >
                    Lag ny kode
                  </Knapp>
                  <Knapp variant="sekundar" className="flex-1" onClick={() => setBekreftKode(false)}>
                    Avbryt
                  </Knapp>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setBekreftKode(true)}
                className="mt-1 min-h-11 text-sm text-skog underline"
              >
                Lag ny kode
              </button>
            )}
          </section>

          <section>
            <Etikett>Medlemmer</Etikett>
            <ul className="overflow-hidden rounded-xl border border-kant bg-white">
              {medlemmer.map((m) => {
                const erMeg = m.bruker_id === meg.bruker_id;
                return (
                  <li key={m.bruker_id} className="flex min-h-11 items-center gap-2 border-b border-kant px-3 py-2 last:border-b-0">
                    <span className="min-w-0 flex-1 text-sm text-tekst">
                      {m.visningsnavn}
                      {erMeg && <span className="text-dempet"> (deg, denne telefonen)</span>}
                    </span>
                    {!erMeg &&
                      (fjerner === m.bruker_id ? (
                        <span className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={laster}
                            onClick={() => utfor(() => fjernMedlem(husstand.id, m.bruker_id)).then(() => setFjerner(null))}
                            className="min-h-11 text-sm font-medium text-varsel"
                          >
                            Fjern
                          </button>
                          <button type="button" onClick={() => setFjerner(null)} className="min-h-11 text-sm text-dempet">
                            Avbryt
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setFjerner(m.bruker_id)}
                          className="min-h-11 text-sm text-dempet underline"
                        >
                          Fjern
                        </button>
                      ))}
                  </li>
                );
              })}
            </ul>
            <p className="mt-1 text-xs text-dempet">
              Har noen byttet telefon, kan du fjerne den gamle. De kommer inn igjen med koden.
            </p>
          </section>

          <section className="space-y-2">
            <Felt etikett="Ditt navn" verdi={navn} sett={setNavn} maxLength={40} />
            {navnEndret && (
              <Knapp
                disabled={laster}
                className="w-full"
                onClick={() => utfor(() => endreVisningsnavn(husstand.id, meg.bruker_id, rensNavn(navn)))}
              >
                Lagre navnet
              </Knapp>
            )}
          </section>

          <Feilmelding>{feil}</Feilmelding>
        </div>
      </div>
    </div>
  );
}
