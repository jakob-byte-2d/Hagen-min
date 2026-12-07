import "ol/ol.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Home, Layers, LocateFixed, Minus, Plus } from "lucide-react";
import OlMap from "ol/Map";
import View from "ol/View";
import type TileLayer from "ol/layer/Tile";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import { circular } from "ol/geom/Polygon";
import { defaults as standardInteraksjoner } from "ol/interaction/defaults";
import { fromLonLat, toLonLat, transformExtent } from "ol/proj";
import { BAKGRUNNER, KREDITERING, eiendomsgrenser, type BakgrunnId } from "./lag";
import { TREFF_PX, nalStil, noyaktighetStil, posisjonStil } from "./nal";
import type { Posisjon } from "./usePosisjon";
import { naermeste, utstrekning, type LonLat } from "../lib/kart";
import { noyaktighetTekst } from "../lib/posisjon";

export interface Nal extends LonLat {
  id: string;
  planteId: string;
  farge: string;
  uthevet?: boolean;
  dempet?: boolean;
}

// Kartet flytter seg til disse punktene hver gang n endres.
export interface Fokus {
  punkter: LonLat[];
  n: number;
}

interface Props {
  hjem: LonLat | null;
  naler: Nal[];
  posisjon: Posisjon;
  vedTrykk?: (sted: LonLat, nal: Nal | null) => void;
  fokus?: Fokus | null;
  className?: string;
  kartKlasse?: string;
}

const HJEM_ZOOM = 19;
const PUNKT_ZOOM = 20;
const MAKS_ZOOM = 21;
const NORGE = { lon: 13, lat: 65, zoom: 4 };
const LAGVALG_NOKKEL = "hagen-min:kartlag";

interface Lagvalg {
  bakgrunn: BakgrunnId;
  eiendom: boolean;
}

// Kartlagene huskes på telefonen, så kartet ser likt ut neste gang.
function lesLagvalg(): Lagvalg {
  const standard: Lagvalg = { bakgrunn: "topografisk", eiendom: true };
  try {
    const lagret = JSON.parse(localStorage.getItem(LAGVALG_NOKKEL) ?? "null") as Partial<Lagvalg> | null;
    if (!lagret) return standard;
    return {
      bakgrunn: BAKGRUNNER.some((b) => b.id === lagret.bakgrunn) ? (lagret.bakgrunn as BakgrunnId) : standard.bakgrunn,
      eiendom: typeof lagret.eiendom === "boolean" ? lagret.eiendom : standard.eiendom,
    };
  } catch {
    return standard;
  }
}

function varighet(): number {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300;
}

const LAGNAVN: Record<string, string> = {
  ...Object.fromEntries(BAKGRUNNER.map((b) => [b.id, b.navn])),
  eiendom: "Eiendomsgrenser",
};

export function Kart({ hjem, naler, posisjon, vedTrykk, fokus, className = "", kartKlasse = "" }: Props) {
  const mal = useRef<HTMLDivElement>(null);
  const kart = useRef<OlMap | null>(null);
  const lag = useRef<Record<string, TileLayer>>({});
  const [nalKilde] = useState(() => new VectorSource());
  const [posKilde] = useState(() => new VectorSource());
  const [valg, setValg] = useState(lesLagvalg);
  const [visLag, setVisLag] = useState(false);
  const [lagFeil, setLagFeil] = useState<string[]>([]);
  const sentrer = useRef(false);
  const forrigeFokus = useRef(fokus?.n);

  // Hendelsene fra OpenLayers skal alltid se siste versjon av disse.
  const siste = useRef({ naler, vedTrykk });
  siste.current = { naler, vedTrykk };

  function passInn(punkter: LonLat[], medBevegelse = true) {
    const m = kart.current;
    const ramme = utstrekning(punkter);
    if (!m || !ramme) return;
    const view = m.getView();
    const [x1, y1, x2, y2] = transformExtent(ramme, "EPSG:4326", "EPSG:3857");
    if (x2 - x1 < 4 && y2 - y1 < 4) {
      view.animate({ center: [(x1 + x2) / 2, (y1 + y2) / 2], zoom: PUNKT_ZOOM, duration: medBevegelse ? varighet() : 0 });
    } else {
      view.fit([x1, y1, x2, y2], { padding: [48, 48, 48, 48], maxZoom: PUNKT_ZOOM, duration: medBevegelse ? varighet() : 0 });
    }
  }

  // Lag kartet én gang.
  useEffect(() => {
    if (!mal.current) return;
    const tellere: Record<string, { ok: number; feil: number }> = {};
    const alle: Record<string, TileLayer> = {};
    for (const b of BAKGRUNNER) alle[b.id] = b.lag();
    alle.eiendom = eiendomsgrenser();
    for (const [id, l] of Object.entries(alle)) {
      tellere[id] = { ok: 0, feil: 0 };
      const kilde = l.getSource();
      kilde?.on("tileloadend", () => {
        tellere[id].ok++;
        setLagFeil((f) => (f.includes(id) ? f.filter((x) => x !== id) : f));
      });
      kilde?.on("tileloaderror", () => {
        tellere[id].feil++;
        if (tellere[id].feil >= 4 && tellere[id].ok === 0) setLagFeil((f) => (f.includes(id) ? f : [...f, id]));
      });
    }
    lag.current = alle;

    const start = hjem ?? NORGE;
    const m = new OlMap({
      target: mal.current,
      layers: [
        ...BAKGRUNNER.map((b) => alle[b.id]),
        alle.eiendom,
        new VectorLayer({ source: posKilde }),
        new VectorLayer({ source: nalKilde }),
      ],
      view: new View({
        center: fromLonLat([start.lon, start.lat]),
        zoom: hjem ? HJEM_ZOOM : NORGE.zoom,
        maxZoom: MAKS_ZOOM,
        enableRotation: false,
      }),
      controls: [],
      interactions: standardInteraksjoner({ doubleClickZoom: false, altShiftDragRotate: false, pinchRotate: false }),
      // Et trykk med fingeren flytter seg ofte litt. Det skal fortsatt regnes som et trykk.
      moveTolerance: 8,
    });
    kart.current = m;
    if (fokus?.punkter.length) passInn(fokus.punkter, false);

    m.on("click", (e) => {
      const { naler, vedTrykk } = siste.current;
      if (!vedTrykk) return;
      const kandidater = naler.map((n) => {
        const [x, y] = m.getPixelFromCoordinate(fromLonLat([n.lon, n.lat]));
        return { nal: n, x, y };
      });
      // Tydelige nåler går foran dempede når de ligger oppå hverandre.
      const treff =
        naermeste(kandidater.filter((k) => !k.nal.dempet), e.pixel[0], e.pixel[1], TREFF_PX) ??
        naermeste(kandidater, e.pixel[0], e.pixel[1], TREFF_PX);
      const [lon, lat] = toLonLat(e.coordinate);
      vedTrykk({ lon, lat }, treff?.nal ?? null);
    });

    return () => {
      m.setTarget(undefined);
      kart.current = null;
    };
    // Kartet lages bare én gang. Endringer i props håndteres av effektene under.
  }, []);

  // Vis valgt bakgrunn og eiendomsgrenser, og husk valget.
  useEffect(() => {
    for (const b of BAKGRUNNER) lag.current[b.id]?.setVisible(b.id === valg.bakgrunn);
    lag.current.eiendom?.setVisible(valg.eiendom);
    try {
      localStorage.setItem(LAGVALG_NOKKEL, JSON.stringify(valg));
    } catch {
      // Uten lagring husker vi bare ikke valget til neste gang.
    }
  }, [valg]);

  useEffect(() => {
    nalKilde.clear();
    nalKilde.addFeatures(
      naler.map((n) => {
        const f = new Feature(new Point(fromLonLat([n.lon, n.lat])));
        f.setStyle(nalStil(n.farge, n.uthevet, n.dempet));
        return f;
      }),
    );
  }, [naler, nalKilde]);

  useEffect(() => {
    posKilde.clear();
    const s = posisjon.siste;
    if (!s) return;
    const ring = new Feature(circular([s.lon, s.lat], s.noyaktighet, 48).transform("EPSG:4326", "EPSG:3857"));
    ring.setStyle(noyaktighetStil());
    const prikk = new Feature(new Point(fromLonLat([s.lon, s.lat])));
    prikk.setStyle(posisjonStil());
    posKilde.addFeatures([ring, prikk]);
    if (sentrer.current && kart.current) {
      sentrer.current = false;
      const view = kart.current.getView();
      view.animate({ center: fromLonLat([s.lon, s.lat]), zoom: Math.max(view.getZoom() ?? 0, HJEM_ZOOM), duration: varighet() });
    }
  }, [posisjon.siste, posKilde]);

  useEffect(() => {
    if (!fokus || fokus.n === forrigeFokus.current) return;
    forrigeFokus.current = fokus.n;
    passInn(fokus.punkter);
  }, [fokus]);

  function zoom(steg: number) {
    const view = kart.current?.getView();
    if (!view) return;
    const z = Math.min(MAKS_ZOOM, Math.max(view.getMinZoom(), (view.getZoom() ?? 0) + steg));
    view.animate({ zoom: z, duration: varighet() });
  }

  function tilEiendommen() {
    if (!hjem) return;
    kart.current?.getView().animate({ center: fromLonLat([hjem.lon, hjem.lat]), zoom: HJEM_ZOOM, duration: varighet() });
  }

  function vekslePosisjon() {
    if (posisjon.status === "aktiv" || posisjon.status === "soker") {
      sentrer.current = false;
      posisjon.stopp();
    } else {
      sentrer.current = true;
      posisjon.start();
    }
  }

  const posisjonPa = posisjon.status === "aktiv" || posisjon.status === "soker";
  const posTekst =
    posisjon.status === "soker"
      ? "Søker …"
      : posisjon.status === "aktiv" && posisjon.siste
        ? noyaktighetTekst(posisjon.siste.noyaktighet)
        : "";
  const synligeFeil = lagFeil.filter((id) => (id === "eiendom" ? valg.eiendom : id === valg.bakgrunn));

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="mb-2 flex items-center gap-2">
        <Verktoy etikett="Zoom inn" onClick={() => zoom(1)}>
          <Plus size={18} />
        </Verktoy>
        <Verktoy etikett="Zoom ut" onClick={() => zoom(-1)}>
          <Minus size={18} />
        </Verktoy>
        {hjem && (
          <Verktoy etikett="Til eiendommen" onClick={tilEiendommen}>
            <Home size={18} />
          </Verktoy>
        )}
        <Verktoy etikett="Min posisjon" trykket={posisjonPa} onClick={vekslePosisjon}>
          <LocateFixed size={18} />
        </Verktoy>
        <Verktoy etikett="Kartlag" trykket={visLag} onClick={() => setVisLag(!visLag)}>
          <Layers size={18} />
        </Verktoy>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-dempet" aria-live="polite">
          {posisjon.status === "aktiv" && (
            <>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-posisjon" aria-hidden="true" />
              <span className="sr-only">Du er her,</span>
            </>
          )}
          {posTekst}
        </span>
      </div>

      {visLag && (
        <div className="mb-2 space-y-1 rounded-xl border border-kant bg-kort p-2">
          <div role="radiogroup" aria-label="Bakgrunn" className="grid grid-cols-2 gap-1 rounded-full bg-papir p-1">
            {BAKGRUNNER.map((b) => {
              const valgt = b.id === valg.bakgrunn;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={valgt}
                  onClick={() => setValg({ ...valg, bakgrunn: b.id })}
                  className={`min-h-11 rounded-full text-sm ${valgt ? "bg-kort font-medium text-skog shadow-sm" : "text-dempet"}`}
                >
                  {b.navn}
                </button>
              );
            })}
          </div>
          <label className="flex min-h-11 items-center gap-3 px-2 text-sm text-tekst">
            <input
              type="checkbox"
              checked={valg.eiendom}
              onChange={(e) => setValg({ ...valg, eiendom: e.target.checked })}
              className="h-5 w-5 accent-skog"
            />
            Eiendomsgrenser
          </label>
        </div>
      )}

      {posisjon.feil && <p className="mb-2 text-xs leading-relaxed text-varsel">{posisjon.feil}</p>}
      {synligeFeil.map((id) => (
        <p key={id} className="mb-2 text-xs leading-relaxed text-varsel">
          Fikk ikke hentet {LAGNAVN[id]} fra Kartverket akkurat nå.
        </p>
      ))}

      <div className={`relative overflow-hidden rounded-xl border border-kant bg-papir ${kartKlasse}`}>
        <div ref={mal} className="absolute inset-0" />
        <a
          href={KREDITERING.lenke}
          target="_blank"
          rel="noreferrer"
          className="absolute right-1 bottom-1 rounded bg-kort/85 px-1.5 py-0.5 text-[11px] text-tekst"
        >
          {KREDITERING.tekst}
        </a>
      </div>
    </div>
  );
}

function Verktoy({
  etikett,
  trykket,
  onClick,
  children,
}: {
  etikett: string;
  trykket?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etikett}
      title={etikett}
      aria-pressed={trykket}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
        trykket ? "border-skog bg-skog text-papir" : "border-kant bg-kort text-skog"
      }`}
    >
      {children}
    </button>
  );
}
