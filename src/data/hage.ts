import { useCallback, useEffect, useRef, useState } from "react";
import { hentPlanter, lagrePlante, lagrePlassering, slettPlante, type Plante } from "./planter";
import { feilmelding } from "../lib/innlogging";
import type { Lagring } from "../lib/planter";
import type { PlanteUtkast } from "../lib/utkast";

const MIN_MELLOMROM_MS = 4000;

// Plantene i husstanden. Alt lagres med en gang det endres. Data hentes på nytt
// når appen åpnes, kommer i fokus og ved fanebytte (maks hvert 4. sekund).
export function useHage(husstandId: string, vedHenting?: () => void) {
  const [planter, setPlanter] = useState<Plante[]>([]);
  const [laster, setLaster] = useState(true);
  const [hentFeil, setHentFeil] = useState("");
  const [lagring, setLagring] = useState<Lagring>({ status: "hvile" });

  const sisteHenting = useRef(0);
  const nr = useRef(0);
  const ekstra = useRef(vedHenting);
  ekstra.current = vedHenting;

  const hent = useCallback(
    async (tving = false) => {
      if (!tving && Date.now() - sisteHenting.current < MIN_MELLOMROM_MS) return;
      sisteHenting.current = Date.now();
      if (!tving) ekstra.current?.();
      const mitt = ++nr.current;
      try {
        const nye = await hentPlanter(husstandId);
        if (mitt !== nr.current) return;
        setPlanter(nye);
        setHentFeil("");
      } catch (e) {
        if (mitt === nr.current) setHentFeil(feilmelding(e));
      } finally {
        if (mitt === nr.current) setLaster(false);
      }
    },
    [husstandId],
  );

  useEffect(() => {
    hent(true);
    const vedSynlig = () => {
      if (document.visibilityState === "visible") hent();
    };
    const vedFokus = () => hent();
    document.addEventListener("visibilitychange", vedSynlig);
    window.addEventListener("focus", vedFokus);
    return () => {
      document.removeEventListener("visibilitychange", vedSynlig);
      window.removeEventListener("focus", vedFokus);
    };
  }, [hent]);

  // Kaster feilen videre, så skjemaet kan bli stående åpent med det brukeren skrev.
  const utfor = useCallback(
    async (handling: () => Promise<void>) => {
      setLagring({ status: "lagrer" });
      try {
        await handling();
        setLagring({ status: "hvile" });
      } catch (e) {
        setLagring({ status: "feil" });
        throw e;
      }
      await hent(true);
    },
    [hent],
  );

  const lagre = useCallback((u: PlanteUtkast) => utfor(() => lagrePlante(husstandId, u)), [utfor, husstandId]);
  const slett = useCallback((id: string) => utfor(() => slettPlante(id)), [utfor]);
  const plasser = useCallback(
    (planteId: string, punkter: { id: string; lon: number; lat: number }[], farge: string) =>
      utfor(() => lagrePlassering(planteId, punkter, farge)),
    [utfor],
  );

  return { planter, laster, hentFeil, lagring, hent, lagre, slett, plasser };
}

export type Hage = ReturnType<typeof useHage>;
