import { useCallback, useEffect, useRef, useState } from "react";
import { posisjonsFeil } from "../lib/posisjon";

export type PosisjonStatus = "av" | "soker" | "aktiv" | "feil";

export interface Fiks {
  lon: number;
  lat: number;
  noyaktighet: number; // meter
  tid: number; // ms
}

// Følger telefonens posisjon mens den er slått på. Posisjonen holdes bare i minnet.
export function usePosisjon() {
  const [status, setStatus] = useState<PosisjonStatus>("av");
  const [siste, setSiste] = useState<Fiks | null>(null);
  const [feil, setFeil] = useState("");
  const vakt = useRef<number | null>(null);
  const harFiks = useRef(false);

  const stopp = useCallback(() => {
    if (vakt.current !== null) navigator.geolocation.clearWatch(vakt.current);
    vakt.current = null;
    harFiks.current = false;
    setStatus("av");
    setSiste(null);
  }, []);

  const start = useCallback(() => {
    if (vakt.current !== null) return;
    setFeil("");
    if (!window.isSecureContext) {
      setStatus("feil");
      setFeil(posisjonsFeil(null, false));
      return;
    }
    if (!("geolocation" in navigator)) {
      setStatus("feil");
      setFeil(posisjonsFeil(null));
      return;
    }
    setStatus("soker");
    vakt.current = navigator.geolocation.watchPosition(
      (p) => {
        harFiks.current = true;
        setSiste({ lon: p.coords.longitude, lat: p.coords.latitude, noyaktighet: p.coords.accuracy, tid: Date.now() });
        setStatus("aktiv");
        setFeil("");
      },
      (e) => {
        // Et kort avbrudd etter at posisjonen er funnet, gjør ingenting. Ellers stopper vi og forklarer.
        if (harFiks.current && e.code !== 1) return;
        if (vakt.current !== null) navigator.geolocation.clearWatch(vakt.current);
        vakt.current = null;
        harFiks.current = false;
        setSiste(null);
        setStatus("feil");
        setFeil(posisjonsFeil(e.code));
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
  }, []);

  useEffect(
    () => () => {
      if (vakt.current !== null) navigator.geolocation.clearWatch(vakt.current);
    },
    [],
  );

  return { status, siste, feil, start, stopp };
}

export type Posisjon = ReturnType<typeof usePosisjon>;
