import { MANED_KORT, MANEDER } from "./maneder";

// Datovisning på bokmål. «nå» kan sendes inn, så funksjonene kan testes.

function gyldig(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

const samme = (a: Date, b: Date) => a.toDateString() === b.toDateString();

// «3. des»
export function datoKort(iso: string | null | undefined): string {
  const d = gyldig(iso);
  return d ? `${d.getDate()}. ${MANED_KORT[d.getMonth()]}` : "";
}

// «i dag 14:32», «i går 09:05» eller «12. jan 08:07»
export function klokkeTid(iso: string | null | undefined, na: Date = new Date()): string {
  const d = gyldig(iso);
  if (!d) return "";
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (samme(d, na)) return `i dag ${hm}`;
  if (samme(d, new Date(na.getTime() - 864e5))) return `i går ${hm}`;
  return `${d.getDate()}. ${MANED_KORT[d.getMonth()]} ${hm}`;
}

// Plantedato fra databasen («2024-05-12») → «12. mai 2024». Leses uten tidssone.
export function plantedatoTekst(dato: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dato ?? "");
  if (!m) return "";
  const mnd = Number(m[2]);
  if (mnd < 1 || mnd > 12) return "";
  return `${Number(m[3])}. ${MANEDER[mnd - 1]} ${m[1]}`;
}
