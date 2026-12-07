// Ren kartlogikk uten OpenLayers: tellere, treff på punkter og koordinater.

export interface LonLat {
  lon: number;
  lat: number;
}

export interface KartPunkt extends LonLat {
  id: string;
}

// 7 desimaler er omtrent 1 cm. Mer gir bare støy i databasen.
export function rundAv(tall: number): number {
  return Math.round(tall * 1e7) / 1e7;
}

export function punktTekst(n: number): string {
  if (n === 0) return "Ingen punkter";
  return n === 1 ? "1 punkt" : `${n} punkter`;
}

export interface Telling {
  plassert: number;
  punkter: number;
  uplassert: number;
}

export function tell(planter: { punkter: unknown[] }[]): Telling {
  let plassert = 0;
  let punkter = 0;
  for (const p of planter) {
    if (p.punkter.length > 0) plassert++;
    punkter += p.punkter.length;
  }
  return { plassert, punkter, uplassert: planter.length - plassert };
}

// «5 planter plassert · 9 punkter»
export function tellerTekst(t: Telling): string {
  const planter = t.plassert === 1 ? "1 plante" : `${t.plassert} planter`;
  return `${planter} plassert · ${punktTekst(t.punkter).toLowerCase()}`;
}

// «3 planter er ikke plassert ennå»
export function uplassertTekst(n: number): string {
  if (n <= 0) return "";
  return n === 1 ? "1 plante er ikke plassert ennå" : `${n} planter er ikke plassert ennå`;
}

// Nærmeste kandidat innenfor maks avstand (i skjermpiksler), ellers null.
export function naermeste<T extends { x: number; y: number }>(kandidater: T[], x: number, y: number, maks: number): T | null {
  let best: T | null = null;
  let minst = Infinity;
  for (const k of kandidater) {
    const d = Math.hypot(k.x - x, k.y - y);
    if (d <= maks && d < minst) {
      minst = d;
      best = k;
    }
  }
  return best;
}

// Trykk i plasseringsmodus: treff på et eget punkt fjerner det, ellers legges et nytt til.
export function vekslePunkt(punkter: KartPunkt[], trykk: LonLat, treffId: string | null, nyId: string): KartPunkt[] {
  if (treffId && punkter.some((p) => p.id === treffId)) return punkter.filter((p) => p.id !== treffId);
  return [...punkter, { id: nyId, lon: rundAv(trykk.lon), lat: rundAv(trykk.lat) }];
}

// [minLon, minLat, maxLon, maxLat] rundt punktene, eller null uten punkter.
export function utstrekning(punkter: LonLat[]): [number, number, number, number] | null {
  if (punkter.length === 0) return null;
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const p of punkter) {
    minLon = Math.min(minLon, p.lon);
    minLat = Math.min(minLat, p.lat);
    maxLon = Math.max(maxLon, p.lon);
    maxLat = Math.max(maxLat, p.lat);
  }
  return [minLon, minLat, maxLon, maxLat];
}

// Har punktlisten endret seg siden den ble åpnet?
export function erEndret(start: KartPunkt[], na: KartPunkt[]): boolean {
  if (start.length !== na.length) return true;
  const ids = new Set(start.map((p) => p.id));
  return na.some((p) => !ids.has(p.id));
}
