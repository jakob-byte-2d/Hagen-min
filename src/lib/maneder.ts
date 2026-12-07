// Månedshjelpere (løftet fra 1.2). Måneder er tall 1–12.

export const MANEDER = [
  "januar", "februar", "mars", "april", "mai", "juni",
  "juli", "august", "september", "oktober", "november", "desember",
] as const;

export const MANED_KORT = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"] as const;

export type Gjentas = "arlig" | "manedlig" | "ukentlig";

export const GJENTAS_TEKST: Record<Gjentas, string> = {
  arlig: "årlig",
  manedlig: "månedlig",
  ukentlig: "ukentlig",
};

export interface MedPeriode {
  mnd_fra: number | null | undefined;
  mnd_til: number | null | undefined;
}

export function normMnd(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d{1,2}$/.test(v.trim()) ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

export function vindu(o: MedPeriode): { fra: number; til: number } {
  const fra = normMnd(o.mnd_fra) ?? 1;
  const til = normMnd(o.mnd_til) ?? fra;
  return { fra, til };
}

// Gjelder oppgaven i måned m? Perioder over årsskiftet (f.eks. nov–mar) går rundt.
export function iManed(o: MedPeriode, m: number): boolean {
  const { fra, til } = vindu(o);
  return fra <= til ? m >= fra && m <= til : m >= fra || m <= til;
}

export function manedsliste(fra: number, til: number): number[] {
  const ut: number[] = [];
  let m = fra;
  for (let i = 0; i < 12; i++) {
    ut.push(m);
    if (m === til) break;
    m = m === 12 ? 1 : m + 1;
  }
  return ut;
}

export function periodeTekst(o: MedPeriode): string {
  const { fra, til } = vindu(o);
  return fra === til ? MANEDER[fra - 1] : `${MANEDER[fra - 1]}–${MANEDER[til - 1]}`;
}

export function stor(s: string): string {
  const t = s.trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}
