import { useState, type FormEvent } from "react";
import { Kort } from "../../komponenter/Kort";
import { Knapp } from "../../komponenter/Knapp";
import { Feilmelding, Felt } from "../../komponenter/Felt";
import { bliMed, opprettHusstand, sikreInnlogging } from "../../data/husstand";
import type { Adresse } from "../../lib/adresse";
import { erGyldigInvitasjonskode, feilmelding, rensInvitasjonskode, rensNavn } from "../../lib/innlogging";
import { AdresseSok } from "./AdresseSok";
import { Skall } from "./Skall";

// Første skjerm: bli med i en hage med kode, eller start en ny.
export function Velkommen({ ferdig }: { ferdig: () => Promise<void> }) {
  const [valg, setValg] = useState<"bli-med" | "ny">("bli-med");
  const [visningsnavn, setVisningsnavn] = useState("");
  const [kode, setKode] = useState("");
  const [hagenavn, setHagenavn] = useState("");
  const [adresse, setAdresse] = useState<Adresse | null>(null);
  const [laster, setLaster] = useState(false);
  const [feil, setFeil] = useState("");

  async function send(e: FormEvent) {
    e.preventDefault();
    const navn = rensNavn(visningsnavn);
    if (!navn) return setFeil("Skriv inn navnet ditt.");
    if (valg === "bli-med" && !erGyldigInvitasjonskode(kode)) {
      return setFeil("Koden har 6 tegn, bokstaver og tall.");
    }
    if (valg === "ny" && !rensNavn(hagenavn)) return setFeil("Gi hagen et navn.");
    if (valg === "ny" && !adresse) return setFeil("Søk opp og velg adressen.");

    setLaster(true);
    setFeil("");
    try {
      await sikreInnlogging();
      if (valg === "bli-med") {
        const funnet = await bliMed(rensInvitasjonskode(kode), navn);
        if (!funnet) {
          setFeil("Fant ingen hage med den koden. Sjekk koden og prøv igjen.");
          return;
        }
      } else if (adresse) {
        await opprettHusstand({
          navn: rensNavn(hagenavn),
          adresse: adresse.tekst,
          lon: adresse.lon,
          lat: adresse.lat,
          visningsnavn: navn,
        });
      }
      await ferdig();
    } catch (err) {
      setFeil(feilmelding(err));
    } finally {
      setLaster(false);
    }
  }

  const fane = (id: typeof valg, tekst: string) => (
    <button
      type="button"
      onClick={() => {
        setValg(id);
        setFeil("");
      }}
      aria-pressed={valg === id}
      className={`min-h-11 flex-1 rounded-full text-sm font-medium ${
        valg === id ? "bg-skog text-papir" : "text-dempet"
      }`}
    >
      {tekst}
    </button>
  );

  return (
    <Skall undertittel="Planter, skjøtsel og hagekart – sammen">
      <div className="mb-3 flex gap-1 rounded-full border border-kant bg-kort p-1">
        {fane("bli-med", "Bli med i en hage")}
        {fane("ny", "Start en ny hage")}
      </div>

      <Kort className="p-4">
        <form onSubmit={send} className="space-y-4">
          {valg === "bli-med" ? (
            <>
              <p className="text-sm leading-relaxed text-dempet">
                Har noen i husstanden allerede startet hagen? Skriv inn koden du har fått av dem.
              </p>
              <Felt
                etikett="Invitasjonskode"
                verdi={kode}
                sett={(v) => setKode(rensInvitasjonskode(v))}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                placeholder="ABC234"
              />
            </>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-dempet">
                Du får en invitasjonskode du kan dele med dem du bor med.
              </p>
              <Felt etikett="Navn på hagen" verdi={hagenavn} sett={setHagenavn} placeholder="Hagen vår" maxLength={80} />
              <AdresseSok valgt={adresse} velg={setAdresse} />
            </>
          )}

          <Felt
            etikett="Ditt navn"
            verdi={visningsnavn}
            sett={setVisningsnavn}
            autoComplete="given-name"
            placeholder="Slik vises du for de andre"
            maxLength={40}
          />

          <Feilmelding>{feil}</Feilmelding>

          <Knapp type="submit" disabled={laster} className="w-full">
            {laster ? "Et øyeblikk …" : valg === "bli-med" ? "Bli med" : "Start hagen"}
          </Knapp>
        </form>
      </Kort>

      <p className="mt-4 px-2 text-center text-xs leading-relaxed text-dempet">
        Du trenger ingen konto. Tilgangen lagres på denne telefonen, og invitasjonskoden er nøkkelen hvis du bytter
        telefon.
      </p>
    </Skall>
  );
}
