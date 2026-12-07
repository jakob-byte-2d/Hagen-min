// Hvordan punktene og posisjonen tegnes på kartet.
// Nålene er blomstmotivet fra Blomst.tsx, i plantens farge og like små som i 1.2.
import Style from "ol/style/Style";
import Icon from "ol/style/Icon";
import CircleStyle from "ol/style/Circle";
import Fill from "ol/style/Fill";
import Stroke from "ol/style/Stroke";
import { asArray } from "ol/color";
import { palett } from "./farger";

// Ikonets bredde i skjermpiksler. Den hvite ringen rundt blomsten blir ca. 2/3 av dette.
export const NAL_PX = 22;
// Hvor nær et trykk må være en nål for å treffe den.
export const TREFF_PX = 22;

const KRONBLAD = [0, 72, 144, 216, 288];
// Tegnes i tre ganger størrelsen, så nålene er skarpe på telefonskjermer.
const SKARPHET = 3;

function nalSvg(farge: string, uthevet: boolean): string {
  const skog = palett("skog");
  const tekst = palett("tekst");
  const blad = KRONBLAD.map(
    (v) =>
      `<ellipse cx="0" cy="-0.5" rx="0.36" ry="0.52" fill="${farge}" stroke="${tekst}" stroke-opacity="0.4" stroke-width="0.07" transform="rotate(${v})"/>`,
  ).join("");
  const ring = uthevet ? `<circle r="1.95" fill="none" stroke="${skog}" stroke-width="0.3"/>` : "";
  const s = NAL_PX * SKARPHET;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="-2.2 -2.2 4.4 4.4"><circle r="1.45" fill="white" fill-opacity="0.92"/>${ring}${blad}<circle r="0.26" fill="${skog}"/></svg>`;
}

const buffer = new Map<string, Style>();

export function nalStil(farge: string, uthevet = false, dempet = false): Style {
  const nokkel = `${farge}|${uthevet}|${dempet}`;
  let stil = buffer.get(nokkel);
  if (!stil) {
    stil = new Style({
      image: new Icon({
        src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(nalSvg(farge, uthevet))}`,
        scale: 1 / SKARPHET,
        opacity: dempet ? 0.35 : 1,
      }),
      zIndex: dempet ? 0 : uthevet ? 2 : 1,
    });
    buffer.set(nokkel, stil);
  }
  return stil;
}

function medAlfa(farge: string, alfa: number): number[] {
  const [r, g, b] = asArray(farge);
  return [r, g, b, alfa];
}

// Blå prikk der telefonen er, og en ring for hvor usikker posisjonen er.
export function posisjonStil(): Style {
  const farge = palett("posisjon");
  return new Style({
    image: new CircleStyle({
      radius: 7,
      fill: new Fill({ color: farge }),
      stroke: new Stroke({ color: "white", width: 2.5 }),
    }),
    zIndex: 3,
  });
}

export function noyaktighetStil(): Style {
  const farge = palett("posisjon");
  return new Style({
    fill: new Fill({ color: medAlfa(farge, 0.12) }),
    stroke: new Stroke({ color: medAlfa(farge, 0.5), width: 1 }),
  });
}
