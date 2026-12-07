import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Save, X } from "lucide-react";
import { Knapp } from "../../komponenter/Knapp";
import { Medaljong } from "../../komponenter/Medaljong";
import { FargeVelger } from "../../komponenter/FargeVelger";
import { Feilmelding } from "../../komponenter/Felt";
import { Kart, type Fokus, type Nal } from "../../kart/Kart";
import { STANDARDFARGE } from "../../kart/farger";
import { usePosisjon, type Fiks } from "../../kart/usePosisjon";
import { erEndret, punktTekst, vekslePunkt, type KartPunkt, type LonLat } from "../../lib/kart";
import { noyaktighetTekst, vurder } from "../../lib/posisjon";
import { feilmelding } from "../../lib/innlogging";
import { nyId } from "../../lib/id";
import type { Plante } from "../../data/planter";

interface Props {
  plante: Plante;
  planter: Plante[];
  hjem: LonLat | null;
  plasser: (planteId: string, punkter: KartPunkt[], farge: string) => Promise<void>;
  lukk: () => void;
}

// Setter punktene for én plante. Ingenting lagres før brukeren trykker «Lagre plasseringen».
export function PlasseringsModus({ plante, planter, hjem, plasser, lukk }: Props) {
  const posisjon = usePosisjon();
  const [start] = useState<KartPunkt[]>(() => plante.punkter.map((p) => ({ id: p.id, lon: p.lon, lat: p.lat })));
  const startFarge = plante.farge || STANDARDFARGE;
  const [punkter, setPunkter] = useState(start);
  const [farge, setFarge] = useState(startFarge);
  const [visFarger, setVisFarger] = useState(false);
  const [fokus, setFokus] = useState<Fokus | null>(() => (start.length ? { punkter: start, n: 0 } : null));
  // «Der jeg står»: når vi begynte å vente, og siste usikre posisjon hvis den aldri ble god nok.
  const [venter, setVenter] = useState<number | null>(null);
  const [usikker, setUsikker] = useState<{ fiks: Fiks | null } | null>(null);
  const [tikk, setTikk] = useState(0);
  const [melding, setMelding] = useState("");
  const [lagrer, setLagrer] = useState(false);
  const [feil, setFeil] = useState("");
  const [bekreftLukk, setBekreftLukk] = useState(false);

  const endret = erEndret(start, punkter) || farge !== startFarge;

  const naler = useMemo<Nal[]>(
    () => [
      ...planter
        .filter((p) => p.id !== plante.id)
        .flatMap((p) =>
          p.punkter.map((pt) => ({
            id: pt.id,
            planteId: p.id,
            lon: pt.lon,
            lat: pt.lat,
            farge: p.farge || STANDARDFARGE,
            dempet: true,
          })),
        ),
      ...punkter.map((pt) => ({ ...pt, planteId: plante.id, farge })),
    ],
    [planter, plante.id, punkter, farge],
  );

  function avbryt() {
    if (endret) setBekreftLukk(true);
    else lukk();
  }

  useEffect(() => {
    const vedTast = (e: KeyboardEvent) => {
      if (e.key === "Escape") avbryt();
    };
    window.addEventListener("keydown", vedTast);
    const forrige = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", vedTast);
      document.body.style.overflow = forrige;
    };
  });

  function trykk(sted: LonLat, nal: Nal | null) {
    setMelding("");
    const treff = nal && nal.planteId === plante.id ? nal.id : null;
    setPunkter((p) => vekslePunkt(p, sted, treff, nyId()));
  }

  function leggTilHer(f: Fiks) {
    setPunkter((p) => vekslePunkt(p, f, null, nyId()));
    setFokus((x) => ({ punkter: [f], n: (x?.n ?? 0) + 1 }));
    setMelding(`La til et punkt der du står (${noyaktighetTekst(f.noyaktighet)}).`);
  }

  function derJegStar() {
    setMelding("");
    setUsikker(null);
    setVenter(Date.now());
    posisjon.start();
  }

  // Venter på en posisjon som er god nok, men ikke lenger enn MAKS_VENT_MS.
  useEffect(() => {
    if (venter === null) return;
    if (posisjon.status === "feil") {
      setVenter(null);
      return;
    }
    const fiks = posisjon.siste && posisjon.siste.tid >= venter - 5000 ? posisjon.siste : null;
    const v = vurder(fiks?.noyaktighet ?? null, Date.now() - venter);
    if (v === "bruk" && fiks) {
      setVenter(null);
      leggTilHer(fiks);
    } else if (v === "usikker") {
      setVenter(null);
      setUsikker({ fiks });
    } else {
      const t = setTimeout(() => setTikk((n) => n + 1), 1000);
      return () => clearTimeout(t);
    }
  }, [venter, posisjon.siste, posisjon.status, tikk]);

  async function lagre() {
    setLagrer(true);
    setFeil("");
    try {
      await plasser(plante.id, punkter, farge);
      lukk();
    } catch (e) {
      setFeil(`${feilmelding(e)} Punktene du har satt, er ikke borte.`);
      setLagrer(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-papir" role="dialog" aria-modal="true" aria-label={`Plasser ${plante.navn}`}>
      <div
        className="flex h-dvh w-full max-w-md flex-col px-3"
        style={{
          paddingTop: "max(env(safe-area-inset-top), 0.75rem)",
          paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)",
        }}
      >
        <div className="flex items-center gap-2">
          <Medaljong farge={farge} storrelse="h-11 w-11" blomst={22} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-serif text-lg leading-tight text-skog">Plasser {plante.navn}</h2>
            <p className="text-xs text-dempet">Trykk der planten står. Trykk på et punkt for å fjerne det.</p>
          </div>
          <button
            type="button"
            onClick={avbryt}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-dempet"
            aria-label="Lukk"
          >
            <X size={18} />
          </button>
        </div>

        {bekreftLukk && (
          <div className="mt-2 rounded-xl border border-varsel-kant bg-varsel-lys p-3">
            <p className="text-sm text-tekst">Plasseringen er ikke lagret. Vil du lukke likevel?</p>
            <div className="mt-2 flex gap-2">
              <Knapp variant="fare" onClick={lukk} className="flex-1">
                Lukk uten å lagre
              </Knapp>
              <Knapp variant="sekundar" onClick={() => setBekreftLukk(false)} className="flex-1">
                Fortsett
              </Knapp>
            </div>
          </div>
        )}

        <div className="mt-2 flex gap-2">
          <Knapp onClick={lagre} disabled={lagrer} className="flex-1">
            <Save size={16} /> {lagrer ? "Lagrer …" : "Lagre plasseringen"}
          </Knapp>
          <button
            type="button"
            onClick={() => setVisFarger(!visFarger)}
            aria-expanded={visFarger}
            aria-label="Velg farge"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 bg-white ${
              visFarger ? "border-skog" : "border-kant"
            }`}
          >
            <span className="h-6 w-6 rounded-full border border-tekst/30" style={{ background: farge }} />
          </button>
        </div>

        {visFarger && (
          <div className="mt-2">
            <FargeVelger
              verdi={farge}
              sett={(f) => {
                setFarge(f);
                setVisFarger(false);
              }}
            />
          </div>
        )}

        <div className="mt-2 grid grid-cols-3 gap-2">
          <Valg onClick={derJegStar} disabled={venter !== null}>
            {venter !== null ? "Finner deg …" : "Der jeg står"}
          </Valg>
          <Valg onClick={() => setPunkter((p) => p.slice(0, -1))} disabled={punkter.length === 0}>
            Angre siste
          </Valg>
          <Valg onClick={() => setPunkter([])} disabled={punkter.length === 0} fare>
            Fjern alle
          </Valg>
        </div>

        <div className="mt-2 font-mono text-xs tracking-widest text-dempet uppercase" aria-live="polite">
          {punktTekst(punkter.length)}
        </div>
        {melding && (
          <p className="mt-1 text-xs text-mose" aria-live="polite">
            {melding}
          </p>
        )}

        {usikker && (
          <div className="mt-2 rounded-xl border border-varsel-kant bg-varsel-lys p-3">
            <p className="text-sm leading-relaxed text-tekst">
              {usikker.fiks
                ? `Posisjonen er usikker (${noyaktighetTekst(usikker.fiks.noyaktighet)}). Trykk heller på kartet der planten står, eller prøv igjen ute under åpen himmel.`
                : "Fant ikke posisjonen i tide. Trykk heller på kartet der planten står, eller prøv igjen."}
            </p>
            <div className="mt-2 flex gap-2">
              {usikker.fiks && (
                <Knapp
                  variant="sekundar"
                  onClick={() => {
                    if (usikker.fiks) leggTilHer(usikker.fiks);
                    setUsikker(null);
                  }}
                  className="flex-1"
                >
                  Legg til likevel
                </Knapp>
              )}
              <Knapp variant="sekundar" onClick={derJegStar} className="flex-1">
                Prøv igjen
              </Knapp>
            </div>
          </div>
        )}

        {feil && (
          <div className="mt-2">
            <Feilmelding>{feil}</Feilmelding>
          </div>
        )}

        <Kart
          hjem={hjem}
          naler={naler}
          posisjon={posisjon}
          fokus={fokus}
          vedTrykk={trykk}
          className="mt-2 min-h-0 flex-1"
          kartKlasse="min-h-0 flex-1"
        />
      </div>
    </div>
  );
}

function Valg({
  onClick,
  disabled,
  fare,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  fare?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center rounded-full border px-2 text-sm font-medium whitespace-nowrap ${
        fare ? "border-varsel-kant text-varsel" : "border-kant text-skog"
      } ${disabled ? "opacity-40" : "active:opacity-75"}`}
    >
      {children}
    </button>
  );
}
