import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { hentMinHusstand, type MinHusstand } from "./husstand";
import { feilmelding } from "../lib/innlogging";

export type Okt =
  | { status: "laster" }
  | { status: "ny" } // ikke med i noen hage ennå
  | { status: "feil"; melding: string }
  | { status: "inne"; okt: Session; min: MinHusstand };

// Holder styr på innloggingen og husstanden til brukeren.
export function useOkt(): { okt: Okt; oppdater: () => Promise<void> } {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [okt, setOkt] = useState<Okt>({ status: "laster" });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_hendelse, ny) => setSession(ny));
    return () => data.subscription.unsubscribe();
  }, []);

  // Bare den siste hentingen får oppdatere tilstanden, så et tregt svar
  // ikke overskriver et nyere (f.eks. rett etter at man er blitt med).
  const sisteHenting = useRef(0);
  const hent = useCallback(async (s: Session) => {
    const nr = ++sisteHenting.current;
    try {
      const min = await hentMinHusstand(s.user.id);
      if (nr !== sisteHenting.current) return;
      setOkt(min ? { status: "inne", okt: s, min } : { status: "ny" });
    } catch (e) {
      if (nr !== sisteHenting.current) return;
      setOkt({ status: "feil", melding: feilmelding(e) });
    }
  }, []);

  // Henter bare på nytt når brukeren byttes, ikke ved hver fornying av innloggingen.
  const brukerId = session === undefined ? undefined : session?.user.id ?? null;
  useEffect(() => {
    if (brukerId === undefined) return;
    if (brukerId === null || !session) {
      setOkt({ status: "ny" });
      return;
    }
    hent(session);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brukerId, hent]);

  const oppdater = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) await hent(data.session);
    else setOkt({ status: "ny" });
  }, [hent]);

  return { okt, oppdater };
}
