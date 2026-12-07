import { useEffect, useState } from "react";
import { MapPin, X } from "lucide-react";
import { sokAdresser, type Adresse } from "../../lib/adresse";
import { Etikett } from "../../komponenter/Felt";

interface Props {
  valgt: Adresse | null;
  velg: (a: Adresse | null) => void;
}

// Søker i Kartverkets adresseregister mens brukeren skriver.
export function AdresseSok({ valgt, velg }: Props) {
  const [tekst, setTekst] = useState("");
  const [treff, setTreff] = useState<Adresse[]>([]);
  const [soker, setSoker] = useState(false);
  const [feil, setFeil] = useState("");

  useEffect(() => {
    if (valgt) return;
    const kontroll = new AbortController();
    const t = setTimeout(async () => {
      if (tekst.trim().length < 3) {
        setTreff([]);
        return;
      }
      setSoker(true);
      setFeil("");
      try {
        setTreff(await sokAdresser(tekst, kontroll.signal));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setFeil("Fikk ikke søkt. Sjekk nettet og prøv igjen.");
      } finally {
        setSoker(false);
      }
    }, 300);
    return () => {
      clearTimeout(t);
      kontroll.abort();
    };
  }, [tekst, valgt]);

  if (valgt) {
    return (
      <div>
        <Etikett>Adresse</Etikett>
        <div className="flex items-center gap-2 rounded-xl border border-mose bg-white px-3 py-2.5">
          <MapPin size={16} className="shrink-0 text-mose" />
          <span className="min-w-0 flex-1 text-base text-tekst">{valgt.tekst}</span>
          <button
            type="button"
            onClick={() => {
              velg(null);
              setTekst("");
              setTreff([]);
            }}
            className="rounded-full p-1.5 text-dempet"
            aria-label="Velg en annen adresse"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label className="block">
        <Etikett>Adresse</Etikett>
        <input
          value={tekst}
          onChange={(e) => setTekst(e.target.value)}
          placeholder="Gate og nummer, sted"
          autoComplete="street-address"
          className="w-full rounded-xl border border-kant bg-white px-3 py-2.5 text-base text-tekst outline-none focus:border-mose"
        />
      </label>
      {soker && <p className="mt-1 text-xs text-dempet">Søker …</p>}
      {feil && <p className="mt-1 text-xs text-varsel">{feil}</p>}
      {treff.length > 0 && (
        <ul className="mt-1 overflow-hidden rounded-xl border border-kant bg-white">
          {treff.map((a) => (
            <li key={`${a.tekst}-${a.lon}`} className="border-b border-kant last:border-b-0">
              <button
                type="button"
                onClick={() => velg(a)}
                className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-sm text-tekst active:bg-papir"
              >
                <MapPin size={14} className="shrink-0 text-mose" />
                {a.tekst}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!soker && tekst.trim().length >= 3 && treff.length === 0 && !feil && (
        <p className="mt-1 text-xs text-dempet">Ingen treff ennå. Prøv gate og husnummer.</p>
      )}
      <p className="mt-1 text-xs text-dempet">Adressesøk fra © Kartverket</p>
    </div>
  );
}
