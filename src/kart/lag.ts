// Alle kartlag i appen defineres her og bare her (se CLAUDE.md).
// Kartverkets åpne tjenester, CC BY 4.0. Krever ingen nøkkel og koster ingenting.
// Kartet vises i Web Mercator (EPSG:3857), som alle lagene under kan levere.
import TileLayer from "ol/layer/Tile";
import XYZ from "ol/source/XYZ";
import TileWMS from "ol/source/TileWMS";

export const KREDITERING = { tekst: "© Kartverket", lenke: "https://www.kartverket.no/" };

export type BakgrunnId = "topografisk" | "terreng";

export interface Bakgrunn {
  id: BakgrunnId;
  navn: string;
  lag: () => TileLayer;
}

// Topografisk norgeskart fra Kartverkets WMTS-cache. Nivå 0–18; nærmere enn det
// forstørres flisene fra nivå 18.
// https://cache.kartverket.no/v1/wmts/1.0.0/WMTSCapabilities.xml
function topografisk(): TileLayer {
  return new TileLayer({
    source: new XYZ({
      url: "https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png",
      maxZoom: 18,
    }),
  });
}

// Skyggerelieff av terrengmodellen fra laserskanning (høydedata.no).
// https://wms.geonorge.no/skwms1/wms.hoyde-dtm?request=GetCapabilities&service=WMS
function terreng(): TileLayer {
  return new TileLayer({
    source: new TileWMS({
      url: "https://wms.geonorge.no/skwms1/wms.hoyde-dtm",
      params: { LAYERS: "DTM:skyggerelieff", FORMAT: "image/png", VERSION: "1.3.0" },
      projection: "EPSG:3857",
    }),
  });
}

export const BAKGRUNNER: Bakgrunn[] = [
  { id: "topografisk", navn: "Topografisk", lag: topografisk },
  { id: "terreng", navn: "Terreng", lag: terreng },
];

// Eiendomsgrenser fra matrikkelen: teiger, grenselinjer, grensepunkter og matrikkelnummer.
// Gjennomsiktig, legges over bakgrunnen.
// https://wms.geonorge.no/skwms1/wms.matrikkelkart?service=wms&request=getcapabilities
export function eiendomsgrenser(): TileLayer {
  return new TileLayer({
    source: new TileWMS({
      url: "https://wms.geonorge.no/skwms1/wms.matrikkelkart",
      params: { LAYERS: "matrikkelkart", FORMAT: "image/png", TRANSPARENT: true, VERSION: "1.3.0" },
      projection: "EPSG:3857",
    }),
    // Grensene har lite å vise langt ute, og tjenesten tegner tregt der.
    minZoom: 15,
  });
}
