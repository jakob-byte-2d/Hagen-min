/*
 * REFERANSE – Hagen min 1.2 (Claude-artifact, desember 2026)
 * Denne fila bygges ikke og importeres ikke. Den er fasiten for hvordan
 * appen oppførte seg, og kilde for ren logikk som løftes over til 2.0.
 * Se docs/referanse/README.md.
 */
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import * as XLSX from "xlsx";
import {
  Leaf, Sparkles, Trash2, Pencil, Download, CalendarDays, X, Check,
  MapPin, Scissors, Droplets, Snowflake, Bug, Sprout, AlertCircle, Plus, Save,
  Search, Heart, RefreshCw, FileSpreadsheet, BookOpen, PenLine,
  ExternalLink, ZoomIn, ZoomOut, Map as KartIkon
} from "lucide-react";

/* ────────────────────────────────────────────────────────────
   Palett – sval sage-papir, skog, bark, oker og dus rose
   ──────────────────────────────────────────────────────────── */
const C = {
  papir: "#F1F3EA",
  kort: "#FBFCF7",
  skog: "#26402C",
  mose: "#5B7553",
  bark: "#7A6248",
  oker: "#B08A3E",
  rose: "#A25F6B",
  roseLys: "#F4E6E8",
  tekst: "#232922",
  dempet: "#6B7266",
  kant: "#DDE0D2",
  varsel: "#8C4A2F",
};

const MÅNEDER = ["januar", "februar", "mars", "april", "mai", "juni",
  "juli", "august", "september", "oktober", "november", "desember"];
const MÅNED_KORT = ["jan", "feb", "mar", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "des"];

const NØKKEL = "hagen:planter";      // delt
const HJERTENØKKEL = "hagen:hjerter"; // delt
const MEGNØKKEL = "hagen:meg";        // personlig
const MODELL = "claude-sonnet-4-6";
const NAVN = ["Jakob", "Kirsten"];
const AUTOLAGRING_MS = 150000; // sikkerhetslagring hvert 2,5 minutt

const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

const andreEnn = (navn) => (navn === "Jakob" ? "Kirsten" : "Jakob");
const stor = (s) => {
  const t = String(s || "").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
};

/* ────────────────────────────────────────────────────────────
   Blomstmotivet – én SVG, brukt fire steder
   ──────────────────────────────────────────────────────────── */
function Blomst({ size = 20, color = C.mose, senter = C.oker, className = "", style = {} }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} style={style} aria-hidden="true">
      {[0, 72, 144, 216, 288].map((v) => (
        <ellipse key={v} cx="24" cy="12.5" rx="7.5" ry="11" fill={color} transform={`rotate(${v} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="5.5" fill={senter} />
    </svg>
  );
}

const MEDALJONG_FARGER = ["#8FA382", "#C39AA3", "#C9AC6F", "#93A6AD"];
function medaljongFarge(navn) {
  let h = 0;
  for (const c of String(navn || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return MEDALJONG_FARGER[h % MEDALJONG_FARGER.length];
}

/* ────────────────────────────────────────────────────────────
   Oppgavetyper – utledet av oppgaveteksten
   ──────────────────────────────────────────────────────────── */
const TYPER = [
  { id: "beskjaering", navn: "Beskjæring", Ikon: Scissors, ord: ["beskjær", "beskjer", "klipp", "skjær", "tynn", "stuss", "kutt", "nedskjær"] },
  { id: "gjodsling", navn: "Gjødsling", Ikon: Sprout, ord: ["gjødsl", "gjodsl", "kompost", "næring", "kalk", "møkk", "jorddekk"] },
  { id: "vanning", navn: "Vanning", Ikon: Droplets, ord: ["vann", "fukt", "tørke", "drypp"] },
  { id: "vinter", navn: "Vinterdekking", Ikon: Snowflake, ord: ["vinter", "dekk", "granbar", "frost", "telt", "isoler", "isolér", "hypp"] },
  { id: "plantevern", navn: "Plantevern", Ikon: Bug, ord: ["sopp", "lus", "snegl", "skadedyr", "sjukdom", "sykdom", "insekt", "rust", "meldugg", "mjøldogg"] },
  { id: "stell", navn: "Stell og deling", Ikon: Blomst, ord: ["del", "omplant", "flytt", "bind", "støtt", "høst", "plant", "løk", "så", "visne", "styr"] },
];
const ANNET = { id: "annet", navn: "Annet", Ikon: Leaf };

function typeFor(oppgave) {
  const t = (String((oppgave && oppgave.oppgave) || "") + " " + String((oppgave && oppgave.notat) || "")).toLowerCase();
  for (const type of TYPER) {
    if (type.ord.some((o) => t.includes(o))) return type;
  }
  return ANNET;
}

/* ────────────────────────────────────────────────────────────
   Månedshjelpere
   ──────────────────────────────────────────────────────────── */
function normMnd(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "number" && v >= 1 && v <= 12) return Math.round(v);
  const s = String(v).trim().toLowerCase();
  if (/^\d{1,2}$/.test(s)) {
    const n = parseInt(s, 10);
    if (n >= 1 && n <= 12) return n;
  }
  const i = MÅNEDER.findIndex((m) => s.startsWith(m.slice(0, 3)));
  return i >= 0 ? i + 1 : null;
}

function vindu(oppgave) {
  const fra = normMnd(oppgave && oppgave.månedFra) || 1;
  const til = normMnd(oppgave && oppgave.månedTil) || fra;
  return { fra, til };
}

function iMåned(oppgave, m) {
  const { fra, til } = vindu(oppgave);
  return fra <= til ? m >= fra && m <= til : m >= fra || m <= til;
}

function månedsliste(fra, til) {
  const ut = [];
  let m = fra;
  for (let i = 0; i < 12; i++) {
    ut.push(m);
    if (m === til) break;
    m = m === 12 ? 1 : m + 1;
  }
  return ut;
}

function periodeTekst(oppgave) {
  const { fra, til } = vindu(oppgave);
  return fra === til ? MÅNEDER[fra - 1] : `${MÅNEDER[fra - 1]}–${MÅNEDER[til - 1]}`;
}

function datoKort(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return `${d.getDate()}. ${MÅNED_KORT[d.getMonth()]}`;
}

function klokkeTid(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const nå = new Date();
  if (nå.toDateString() === d.toDateString()) return `i dag ${hm}`;
  if (new Date(nå - 864e5).toDateString() === d.toDateString()) return `i går ${hm}`;
  return `${d.getDate()}. ${MÅNED_KORT[d.getMonth()]} ${hm}`;
}

function relativTid(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const nå = new Date();
  const diff = nå - d;
  if (diff < 60e3) return "akkurat nå";
  if (nå.toDateString() === d.toDateString()) return "i dag";
  if (new Date(nå - 864e5).toDateString() === d.toDateString()) return "i går";
  const dager = Math.floor(diff / 864e5);
  if (dager < 7) return `for ${dager} dager siden`;
  return `${d.getDate()}. ${MÅNEDER[d.getMonth()]}`;
}

/* ────────────────────────────────────────────────────────────
   Plantebiblioteket – norsk minimum skjøtsel, virker uten AI
   ──────────────────────────────────────────────────────────── */
const BIBLIOTEK = [
  { navn: "Rododendron", latin: "Rhododendron", alias: ["rhododendron", "alperose"],
    herdighet: "H4–H6, avhengig av sort", plassering: "Halvskygge, skjermet mot vintersol og vind",
    jord: "Sur, humusrik og godt drenert", vanning: "Jevnt fuktig; regnvann er best",
    gjødsling: "Surjordsgjødsel april–mai", beskjæring: { "når": "Sjelden nødvendig", hvordan: "Fjern kun skadde greiner etter blomstring" },
    vinterdekking: "Granbar rundt unge planter i utsatte strøk", sykdommer: "Rotråte i våt jord, knoppdød",
    oppgaver: [
      { oppgave: "Gjødsle med surjordsgjødsel", månedFra: 4, månedTil: 5, gjentas: "årlig", notat: "Ikke gjødsle etter juli." },
      { oppgave: "Vann grundig i tørkeperioder", månedFra: 5, månedTil: 9, gjentas: "månedlig", notat: "Jorda skal aldri tørke helt ut." },
    ] },
  { navn: "Hagehortensia", latin: "Hydrangea macrophylla", alias: ["hortensia"],
    herdighet: "H3–H4", plassering: "Halvskygge, lunt", jord: "Næringsrik og fuktighetsholdende",
    vanning: "Rikelig i varme perioder", gjødsling: "Vår og forsommer",
    beskjæring: { "når": "April", hvordan: "Fjern fjorårets blomsterstander ned til friskt knoppepar" },
    vinterdekking: "Dekk basis med løv eller granbar i kalde strøk", sykdommer: "Meldugg, bladlus",
    oppgaver: [
      { oppgave: "Beskjær ned til friskt knoppepar", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "Ikke klipp om høsten — knoppene sitter i fjorårsveden." },
      { oppgave: "Vann rikelig i tørke", månedFra: 6, månedTil: 8, gjentas: "månedlig", notat: "" },
    ] },
  { navn: "Syrinhortensia", latin: "Hydrangea paniculata", alias: ["paniculata", "limelight"],
    herdighet: "H5–H6", plassering: "Sol til halvskygge", jord: "Næringsrik, jevnt fuktig",
    vanning: "I tørkeperioder", gjødsling: "Vår",
    beskjæring: { "når": "Mars–april", hvordan: "Klipp hardt ned til 2–3 knoppepar; blomstrer på årsskudd" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [
      { oppgave: "Beskjær hardt ned", månedFra: 3, månedTil: 4, gjentas: "årlig", notat: "Blomstrer på nye skudd — tåler kraftig klipp." },
    ] },
  { navn: "Rose", latin: "Rosa", alias: ["roser", "rosebusk", "buskrose"],
    herdighet: "H3–H6, sortsavhengig", plassering: "Full sol, luftig", jord: "Dyp, næringsrik leirholdig jord",
    vanning: "Ved rota i tørke, ikke over bladene", gjødsling: "Mai og etter første blomstring",
    beskjæring: { "når": "April–mai, ved bjørkeløvsprett", hvordan: "Skjær til friskt vev, åpne midten av busken" },
    vinterdekking: "Hypp jord over podestedet i november", sykdommer: "Meldugg, svartflekk, bladlus",
    oppgaver: [
      { oppgave: "Beskjær ned til friskt vev", månedFra: 4, månedTil: 5, gjentas: "årlig", notat: "Vent til bjørka har museører." },
      { oppgave: "Gjødsle", månedFra: 5, månedTil: 6, gjentas: "årlig", notat: "" },
      { oppgave: "Hypp jord over podestedet", månedFra: 11, månedTil: 11, gjentas: "årlig", notat: "Fjernes forsiktig i april." },
    ] },
  { navn: "Klatrerose", latin: "Rosa", alias: ["klatreroser"],
    herdighet: "H3–H5", plassering: "Full sol mot vegg eller espalier", jord: "Dyp og næringsrik",
    vanning: "Ved rota i tørke", gjødsling: "Mai",
    beskjæring: { "når": "April", hvordan: "Fjern dødt, bind hovedgreiner vannrett for mer blomst" },
    vinterdekking: "Dekk basis i kalde strøk", sykdommer: "Meldugg, svartflekk",
    oppgaver: [
      { oppgave: "Beskjær og bind opp greiner", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "Vannrette greiner gir flest blomster." },
      { oppgave: "Gjødsle", månedFra: 5, månedTil: 5, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Syrin", latin: "Syringa vulgaris", alias: ["syriner"],
    herdighet: "H7", plassering: "Full sol", jord: "Kalkholdig, veldrenert; nøysom",
    vanning: "Klarer seg selv etter etablering", gjødsling: "Sjelden nødvendig",
    beskjæring: { "når": "Rett etter blomstring", hvordan: "Tynn ut gamle greiner ved basis" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt; rotskudd kan bre seg",
    oppgaver: [
      { oppgave: "Tynn ut gamle greiner etter blomstring", månedFra: 6, månedTil: 6, gjentas: "årlig", notat: "Holder busken ung — trengs ikke hvert år." },
    ] },
  { navn: "Pion", latin: "Paeonia", alias: ["peon", "pioner", "bondepion", "silkepion"],
    herdighet: "H7", plassering: "Sol, står best urørt i mange år", jord: "Dyp, næringsrik",
    vanning: "Sjelden nødvendig", gjødsling: "Litt kompost om våren",
    beskjæring: { "når": "Oktober", hvordan: "Skjær ned og fjern alt bladverk" },
    vinterdekking: "Ikke nødvendig; ikke plant dypt", sykdommer: "Gråskimmel — derfor fjernes bladverket",
    oppgaver: [
      { oppgave: "Skjær ned og fjern bladverket", månedFra: 10, månedTil: 10, gjentas: "årlig", notat: "Kast bladene, ikke kompostér — forebygger gråskimmel." },
    ] },
  { navn: "Hosta", latin: "Hosta", alias: ["bladlilje"],
    herdighet: "H7", plassering: "Skygge til halvskygge", jord: "Fuktig, humusrik",
    vanning: "I langvarig tørke", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Ikke nødvendig", hvordan: "Vissent løv kan fjernes vår eller høst" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Snegler elsker den — plukk ved behov",
    oppgaver: [] },
  { navn: "Lavendel", latin: "Lavandula angustifolia", alias: ["lavendler"],
    herdighet: "H3–H4", plassering: "Full sol, varmt og tørt", jord: "Skrinn, kalkholdig, svært veldrenert",
    vanning: "Tåler tørke; hater våte føtter", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "April", hvordan: "Klipp av en tredjedel, aldri ned i gammel ved" },
    vinterdekking: "Godt drenert jord er viktigste vinterbeskyttelse", sykdommer: "Råtner i våt jord",
    oppgaver: [
      { oppgave: "Klipp tilbake en tredjedel", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "Aldri ned i gammel ved — den skyter ikke derfra." },
    ] },
  { navn: "Epletre", latin: "Malus domestica", alias: ["eple", "epler"],
    herdighet: "H1–H5, sortsavhengig", plassering: "Full sol, lunt", jord: "Dyp, veldrenert",
    vanning: "Unge trær i tørke", gjødsling: "April–mai",
    beskjæring: { "når": "Mars–april", hvordan: "Åpne krona for lys, fjern vannskudd og kryssende greiner" },
    vinterdekking: "Gnagerbeskyttelse rundt stammen på unge trær", sykdommer: "Skurv, fruktmøll",
    oppgaver: [
      { oppgave: "Beskjær krona", månedFra: 3, månedTil: 4, gjentas: "årlig", notat: "Lys og luft inn i krona gir bedre frukt." },
      { oppgave: "Gjødsle", månedFra: 4, månedTil: 5, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Pæretre", latin: "Pyrus communis", alias: ["pære", "pærer"],
    herdighet: "H2–H4", plassering: "Full sol, den varmeste plassen i hagen", jord: "Dyp, næringsrik",
    vanning: "Unge trær i tørke", gjødsling: "Vår",
    beskjæring: { "når": "Mars–april", hvordan: "Som eple, men mer forsiktig" },
    vinterdekking: "Gnagerbeskyttelse på unge trær", sykdommer: "Pærerust — unngå einer i nærheten",
    oppgaver: [
      { oppgave: "Beskjær krona", månedFra: 3, månedTil: 4, gjentas: "årlig", notat: "" },
      { oppgave: "Gjødsle", månedFra: 4, månedTil: 5, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Plommetre", latin: "Prunus domestica", alias: ["plomme", "plommer"],
    herdighet: "H2–H4", plassering: "Full sol, lunt", jord: "Næringsrik, veldrenert",
    vanning: "I tørke under fruktsetting", gjødsling: "Vår",
    beskjæring: { "når": "Juli–august, aldri om vinteren", hvordan: "Lett tynning etter høsting" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Sølvglans — derfor sommerskjæring",
    oppgaver: [
      { oppgave: "Beskjær etter høsting", månedFra: 7, månedTil: 8, gjentas: "årlig", notat: "Vinterskjæring gir sølvglans — vent til sommeren." },
    ] },
  { navn: "Kirsebærtre", latin: "Prunus avium", alias: ["kirsebær", "moreller", "morelltre"],
    herdighet: "H2–H4", plassering: "Full sol", jord: "Dyp, veldrenert",
    vanning: "I tørke under modning", gjødsling: "Vår",
    beskjæring: { "når": "Etter høsting", hvordan: "Lett tynning, som plomme" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Kirsebærflue, heggeflekk",
    oppgaver: [
      { oppgave: "Beskjær etter høsting", månedFra: 8, månedTil: 8, gjentas: "årlig", notat: "Aldri om vinteren." },
    ] },
  { navn: "Rips", latin: "Ribes rubrum", alias: ["ripsbusk"],
    herdighet: "H7", plassering: "Sol til halvskygge", jord: "Næringsrik, fuktighetsholdende",
    vanning: "I tørke under bærmodning", gjødsling: "April",
    beskjæring: { "når": "Februar–mars", hvordan: "Fjern greiner eldre enn 4–5 år ved basis" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Bladlus, mjøldogg",
    oppgaver: [
      { oppgave: "Tynn ut gamle greiner", månedFra: 2, månedTil: 3, gjentas: "årlig", notat: "Bærer best på 2–3 år gamle greiner." },
      { oppgave: "Gjødsle", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Solbær", latin: "Ribes nigrum", alias: ["solbærbusk"],
    herdighet: "H7", plassering: "Sol", jord: "Næringsrik og fuktig",
    vanning: "I tørke under bærmodning", gjødsling: "April",
    beskjæring: { "når": "Februar–mars", hvordan: "Fjern en tredjedel av de eldste greinene ved basis" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Solbærgallmidd, mjøldogg",
    oppgaver: [
      { oppgave: "Tynn ut gamle greiner", månedFra: 2, månedTil: 3, gjentas: "årlig", notat: "Bærer best på ungt skudd." },
      { oppgave: "Gjødsle", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Stikkelsbær", latin: "Ribes uva-crispa", alias: ["stikkelsbærbusk"],
    herdighet: "H6", plassering: "Sol, luftig mot mjøldogg", jord: "Næringsrik, veldrenert",
    vanning: "I tørke", gjødsling: "April",
    beskjæring: { "når": "Februar–mars", hvordan: "Åpne busken for lys og luft" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Stikkelsbærdreper (mjøldogg)",
    oppgaver: [
      { oppgave: "Tynn og åpne busken", månedFra: 2, månedTil: 3, gjentas: "årlig", notat: "Luftig busk får mindre mjøldogg." },
    ] },
  { navn: "Bringebær", latin: "Rubus idaeus", alias: ["bringebærbusk"],
    herdighet: "H5–H7", plassering: "Sol, med oppbinding", jord: "Veldrenert, næringsrik",
    vanning: "I tørke under bæring", gjødsling: "Vår",
    beskjæring: { "når": "August–september", hvordan: "Skjær avbårne skudd ved bakken, bind opp nye" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Skuddsyke, bringebærbille",
    oppgaver: [
      { oppgave: "Skjær ut avbårne skudd og bind opp nye", månedFra: 8, månedTil: 9, gjentas: "årlig", notat: "Gjelder sorter som bærer på fjorårsskudd." },
      { oppgave: "Gjødsle", månedFra: 4, månedTil: 5, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Jordbær", latin: "Fragaria × ananassa", alias: ["jordbærplante"],
    herdighet: "H6–H7", plassering: "Full sol", jord: "Næringsrik, veldrenert",
    vanning: "Jevnt under blomstring og modning", gjødsling: "April og etter høsting",
    beskjæring: { "når": "Etter høsting", hvordan: "Klipp av gammelt bladverk, spar hjerteskuddet" },
    vinterdekking: "Fiberduk i barfrost-strøk", sykdommer: "Gråskimmel, jordbærsnutebille",
    oppgaver: [
      { oppgave: "Fjern gammelt bladverk etter høsting", månedFra: 7, månedTil: 8, gjentas: "årlig", notat: "Spar hjerteskuddet i midten." },
      { oppgave: "Gjødsle", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Hageblåbær", latin: "Vaccinium corymbosum", alias: ["blåbær", "blåbærbusk"],
    herdighet: "H4–H6", plassering: "Sol til lett skygge", jord: "Sur torvjord, pH 4–5",
    vanning: "Jevnt fuktig, helst regnvann", gjødsling: "Surjordsgjødsel april–mai",
    beskjæring: { "når": "Mars", hvordan: "Tynn eldre greiner på etablerte busker" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Klorose i for basisk jord",
    oppgaver: [
      { oppgave: "Gjødsle med surjordsgjødsel", månedFra: 4, månedTil: 5, gjentas: "årlig", notat: "" },
      { oppgave: "Vann i tørke", månedFra: 6, månedTil: 8, gjentas: "månedlig", notat: "Regnvann er best — kalkholdig vann gir gule blad." },
    ] },
  { navn: "Klematis", latin: "Clematis", alias: ["klematiser"],
    herdighet: "H3–H6, sortsavhengig", plassering: "Sol på toppen, skygge ved rota", jord: "Næringsrik, kjølig og fuktig ved rota",
    vanning: "I tørke", gjødsling: "Vår",
    beskjæring: { "når": "Mars–april, avhengig av gruppe", hvordan: "Storblomstrede: lett; viticella: hardt ned" },
    vinterdekking: "Dekk rotpartiet", sykdommer: "Klematisvisning på storblomstrede",
    oppgaver: [
      { oppgave: "Beskjær etter sortens gruppe", månedFra: 3, månedTil: 4, gjentas: "årlig", notat: "Viticella-typer klippes hardt, vårblomstrende nesten ikke." },
    ] },
  { navn: "Spirea", latin: "Spiraea", alias: ["spirea", "brudespirea"],
    herdighet: "H6–H7", plassering: "Sol", jord: "Nøysom",
    vanning: "Klarer seg selv", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Vårblomstrende: etter blomstring. Sommerblomstrende: tidlig vår", hvordan: "Tynn eller klipp ned" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [
      { oppgave: "Beskjær", månedFra: 4, månedTil: 6, gjentas: "årlig", notat: "Vårblomstrende etter blomstring, sommerblomstrende i april." },
    ] },
  { navn: "Sommerfuglbusk", latin: "Buddleja davidii", alias: ["buddleja", "sommerfuglbusken"],
    herdighet: "H3", plassering: "Full sol, lunt", jord: "Veldrenert",
    vanning: "I tørke første år", gjødsling: "Litt om våren",
    beskjæring: { "når": "April", hvordan: "Klipp hardt ned til 30–50 cm; blomstrer på årsskudd" },
    vinterdekking: "Dekk basis med løv i november", sykdommer: "Fryser ofte ned, skyter fra basis",
    oppgaver: [
      { oppgave: "Klipp hardt ned", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "Ser død ut lenge om våren — vent med å gi opp." },
      { oppgave: "Dekk basis med løv", månedFra: 11, månedTil: 11, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Forsythia", latin: "Forsythia", alias: ["gullbusk"],
    herdighet: "H4–H6", plassering: "Sol", jord: "Nøysom",
    vanning: "Klarer seg selv", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Rett etter blomstring", hvordan: "Tynn ut gamle greiner ved basis" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [
      { oppgave: "Tynn etter blomstring", månedFra: 5, månedTil: 6, gjentas: "årlig", notat: "Blomstrer på fjorårsved — ikke klipp om høsten." },
    ] },
  { navn: "Duftskjærsmin", latin: "Philadelphus coronarius", alias: ["skjærsmin", "jasmin", "pipeblomst"],
    herdighet: "H4–H6", plassering: "Sol til halvskygge", jord: "Nøysom",
    vanning: "Klarer seg selv", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Etter blomstring", hvordan: "Tynn ut gamle greiner" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Bladlus",
    oppgaver: [
      { oppgave: "Tynn etter blomstring", månedFra: 7, månedTil: 7, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Magnolia", latin: "Magnolia", alias: ["magnoliatre"],
    herdighet: "H3–H4", plassering: "Lunt, skjermet mot morgensol på frosne knopper", jord: "Humusrik, lett sur",
    vanning: "Unge planter i tørke", gjødsling: "Sparsomt",
    beskjæring: { "når": "Helst aldri", hvordan: "Kun skadde greiner, etter blomstring" },
    vinterdekking: "Dekk rotpartiet på unge planter", sykdommer: "Frostskade på knopper",
    oppgaver: [
      { oppgave: "Vann ung plante i tørke", månedFra: 5, månedTil: 8, gjentas: "månedlig", notat: "Etablerte trær klarer seg selv." },
    ] },
  { navn: "Japansk lønn", latin: "Acer palmatum", alias: ["japanlønn", "viftelønn"],
    herdighet: "H3–H4", plassering: "Lunt, halvskygge, skjermet mot vind", jord: "Humusrik, veldrenert, lett sur",
    vanning: "Jevnt fuktig", gjødsling: "Sparsomt",
    beskjæring: { "når": "Helst aldri", hvordan: "Kun døde greiner, sensommer" },
    vinterdekking: "Dekk rotpartiet, vurder striesekk rundt unge planter", sykdommer: "Frosttørke, visnesyke",
    oppgaver: [
      { oppgave: "Dekk rotpartiet før vinteren", månedFra: 11, månedTil: 11, gjentas: "årlig", notat: "Særlig viktig de første årene." },
    ] },
  { navn: "Thuja", latin: "Thuja occidentalis", alias: ["tuja", "thujahekk", "smaragd"],
    herdighet: "H4–H6", plassering: "Sol til halvskygge", jord: "Fuktighetsholdende",
    vanning: "Rikelig de to første årene og i tørke", gjødsling: "Vår",
    beskjæring: { "når": "Juni", hvordan: "Klipp lett, aldri inn i bar ved" },
    vinterdekking: "Vann godt før frost — vintertørke er største trussel", sykdommer: "Brunfarging av vintertørke",
    oppgaver: [
      { oppgave: "Klipp hekken", månedFra: 6, månedTil: 6, gjentas: "årlig", notat: "Aldri inn i bar ved — den blir ikke grønn igjen." },
      { oppgave: "Vann grundig i tørke og før frost", månedFra: 6, månedTil: 10, gjentas: "månedlig", notat: "" },
    ] },
  { navn: "Liguster", latin: "Ligustrum vulgare", alias: ["ligusterhekk"],
    herdighet: "H3–H4", plassering: "Sol til halvskygge", jord: "Nøysom",
    vanning: "Første år", gjødsling: "Vår ved behov",
    beskjæring: { "når": "Juni og august", hvordan: "Klipp smalere i toppen enn i bunnen" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [
      { oppgave: "Klipp hekken", månedFra: 6, månedTil: 8, gjentas: "månedlig", notat: "To klipp holder: juni og august." },
    ] },
  { navn: "Bøkehekk", latin: "Fagus sylvatica", alias: ["bøk", "agnbøk", "agnbøkhekk"],
    herdighet: "H3–H5", plassering: "Sol til halvskygge", jord: "Veldrenert",
    vanning: "De to første årene", gjødsling: "Ved behov",
    beskjæring: { "når": "Juni–juli", hvordan: "Ett klipp i sesongen holder formen" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Bøkelus",
    oppgaver: [
      { oppgave: "Klipp hekken", månedFra: 6, månedTil: 7, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Barlind", latin: "Taxus baccata", alias: ["barlindhekk"],
    herdighet: "H4–H5", plassering: "Sol til dyp skygge", jord: "Veldrenert",
    vanning: "Første år", gjødsling: "Ved behov",
    beskjæring: { "når": "Juni", hvordan: "Tåler hard klipp, skyter fra gammel ved" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Giftig — vær obs med barn og husdyr",
    oppgaver: [
      { oppgave: "Klipp hekken", månedFra: 6, månedTil: 6, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Lupin", latin: "Lupinus", alias: ["lupiner"],
    herdighet: "H7", plassering: "Sol", jord: "Nøysom, litt sur",
    vanning: "Ikke nødvendig", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Etter frømodning om ønskelig", hvordan: "Skjær ned stengler" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Frør seg villig — fjern frøstander om du vil begrense den",
    oppgaver: [] },
  { navn: "Solhatt", latin: "Echinacea / Rudbeckia", alias: ["rudbeckia", "echinacea"],
    herdighet: "H4–H7", plassering: "Full sol", jord: "Veldrenert",
    vanning: "Tåler tørke", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Vår", hvordan: "Fjern fjorårets stengler — la dem stå i vinter for fuglene" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [] },
  { navn: "Storkenebb", latin: "Geranium", alias: ["hagestorkenebb", "geranium"],
    herdighet: "H7", plassering: "Sol til skygge", jord: "Nøysom",
    vanning: "Ikke nødvendig", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Etter første blomstring om ønskelig", hvordan: "Klipp ned for ny bladvekst" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [] },
  { navn: "Daglilje", latin: "Hemerocallis", alias: ["dagliljer"],
    herdighet: "H7", plassering: "Sol til halvskygge", jord: "Nøysom",
    vanning: "Ikke nødvendig", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Ikke nødvendig", hvordan: "" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [] },
  { navn: "Iris", latin: "Iris germanica", alias: ["hageiris", "skjeggiris"],
    herdighet: "H6–H7", plassering: "Full sol, rhizomene skal se sola", jord: "Skrinn, veldrenert",
    vanning: "Ikke nødvendig", gjødsling: "Sparsomt",
    beskjæring: { "når": "Ikke nødvendig", hvordan: "Del rhizomene hvert 4.–5. år etter blomstring" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Rhizomeråte i våt jord",
    oppgaver: [] },
  { navn: "Tulipan", latin: "Tulipa", alias: ["tulipaner"],
    herdighet: "H6", plassering: "Sol, veldrenert", jord: "Veldrenert — løken råtner i vått",
    vanning: "Ikke nødvendig", gjødsling: "Litt ved spiring",
    beskjæring: { "når": "Etter blomstring", hvordan: "La bladverket visne helt ned før fjerning" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Tulipanbrann",
    oppgaver: [
      { oppgave: "La bladverket visne ned naturlig", månedFra: 5, månedTil: 6, gjentas: "årlig", notat: "Bladene lader løken til neste år — ikke klipp for tidlig." },
    ] },
  { navn: "Påskelilje", latin: "Narcissus", alias: ["narsiss", "påskeliljer", "pinselilje"],
    herdighet: "H6–H7", plassering: "Sol til halvskygge", jord: "Veldrenert",
    vanning: "Ikke nødvendig", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Etter nedvisning", hvordan: "La bladene visne ned naturlig" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt; hjortedyr unngår den",
    oppgaver: [] },
  { navn: "Rabarbra", latin: "Rheum rhabarbarum", alias: ["rabarbraplante"],
    herdighet: "H8", plassering: "Sol", jord: "Dyp, svært næringsrik",
    vanning: "I tørke under høsting", gjødsling: "Rikelig kompost eller husdyrgjødsel om våren",
    beskjæring: { "når": "Ikke nødvendig", hvordan: "Fjern blomsterstengler når de kommer" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [
      { oppgave: "Gjødsle rikelig", månedFra: 4, månedTil: 4, gjentas: "årlig", notat: "Storeter — kompost eller husdyrgjødsel." },
    ] },
  { navn: "Plen", latin: "", alias: ["gressplen", "gress", "gresset", "plenen"],
    herdighet: "Hele landet", plassering: "Sol gir tettest plen", jord: "Veldrenert; kalk ved mose og lav pH",
    vanning: "Sjelden og grundig fremfor ofte og lite", gjødsling: "Mai og august",
    beskjæring: { "når": "Vekstsesongen", hvordan: "Klipp aldri mer enn en tredjedel av høyden" },
    vinterdekking: "Ikke gå på frossen plen", sykdommer: "Mose ved skygge, fukt og lav pH",
    oppgaver: [
      { oppgave: "Gjødsle plenen", månedFra: 5, månedTil: 8, gjentas: "årlig", notat: "Én runde i mai og én i august holder." },
    ] },
  { navn: "Kaprifol", latin: "Lonicera", alias: ["vivendel", "kaprifolium"],
    herdighet: "H3–H6", plassering: "Sol til halvskygge, klatrestøtte", jord: "Næringsrik, fuktighetsholdende",
    vanning: "I tørke", gjødsling: "Vår",
    beskjæring: { "når": "Etter blomstring", hvordan: "Tynn ved behov" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Bladlus, meldugg i tørke",
    oppgaver: [
      { oppgave: "Tynn etter blomstring", månedFra: 8, månedTil: 8, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Villvin", latin: "Parthenocissus", alias: ["rådhusvillvin", "klatrevillvin"],
    herdighet: "H4–H6", plassering: "Sol til skygge, selvklatrende", jord: "Nøysom",
    vanning: "Første år", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Sommer", hvordan: "Styr veksten bort fra takrenner, vinduer og treverk" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Lite utsatt",
    oppgaver: [
      { oppgave: "Styr veksten bort fra takrenner og vinduer", månedFra: 6, månedTil: 8, gjentas: "årlig", notat: "" },
    ] },
  { navn: "Astilbe", latin: "Astilbe", alias: ["spirea-astilbe", "perlespirea"],
    herdighet: "H6–H7", plassering: "Halvskygge", jord: "Fuktig, humusrik — tåler ikke tørke",
    vanning: "Jevnt fuktig hele sesongen", gjødsling: "Litt kompost vår",
    beskjæring: { "når": "Vår", hvordan: "Fjern fjorårets stengler" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Svir i tørke",
    oppgaver: [
      { oppgave: "Vann i tørkeperioder", månedFra: 6, månedTil: 8, gjentas: "månedlig", notat: "Tørke er det eneste som tar knekken på den." },
    ] },
  { navn: "Prydgress", latin: "Miscanthus / Calamagrostis", alias: ["prydgräs", "elefantgress", "kinagress", "sølvbunke"],
    herdighet: "H4–H7, sortsavhengig", plassering: "Sol", jord: "Veldrenert",
    vanning: "Første år", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Mars–april", hvordan: "Klipp ned til 10–15 cm før ny vekst" },
    vinterdekking: "La det stå i vinter — beskytter rota og er vakkert med rim", sykdommer: "Lite utsatt",
    oppgaver: [
      { oppgave: "Klipp ned før ny vekst", månedFra: 3, månedTil: 4, gjentas: "årlig", notat: "La gresset stå gjennom vinteren." },
    ] },
  { navn: "Ridderspore", latin: "Delphinium", alias: ["riddersporer"],
    herdighet: "H5–H7", plassering: "Sol, skjermet mot vind", jord: "Dyp, næringsrik",
    vanning: "I tørke", gjødsling: "Vår",
    beskjæring: { "når": "Etter blomstring", hvordan: "Klipp ned for mulig gjenblomstring" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Snegler om våren, meldugg",
    oppgaver: [
      { oppgave: "Sett opp støtte tidlig", månedFra: 5, månedTil: 5, gjentas: "årlig", notat: "De høye stenglene knekker i vind uten støtte." },
    ] },
  { navn: "Svarthyll", latin: "Sambucus nigra", alias: ["hyll", "hylletre"],
    herdighet: "H4–H6", plassering: "Sol til halvskygge", jord: "Næringsrik, fuktig",
    vanning: "Klarer seg selv", gjødsling: "Ikke nødvendig",
    beskjæring: { "når": "Mars", hvordan: "Tåler hard nedskjæring" },
    vinterdekking: "Ikke nødvendig", sykdommer: "Bladlus",
    oppgaver: [
      { oppgave: "Beskjær ved behov", månedFra: 3, månedTil: 3, gjentas: "årlig", notat: "Tåler å klippes hardt ned." },
    ] },
];

function normNavn(s) {
  return String(s || "").toLowerCase()
    .replace(/['’´`"\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function finnIBibliotek(inp) {
  const q = normNavn(inp);
  if (q.length < 3) return null;
  const qKompakt = q.replace(/ /g, "");
  let best = null, bestPoeng = 0;
  for (const p of BIBLIOTEK) {
    const kandidater = [normNavn(p.navn)].concat(p.alias.map(normNavn));
    for (const a of kandidater) {
      if (!a) continue;
      let poeng = 0;
      if (q === a || qKompakt === a.replace(/ /g, "")) poeng = 100;
      else if (q.startsWith(a + " ") || a.startsWith(q)) poeng = 80 - Math.abs(a.length - q.length);
      else if (q.includes(a) && a.length >= 4) poeng = 60 + a.length;
      else if (a.includes(q) && q.length >= 4) poeng = 50 + q.length;
      if (poeng > bestPoeng) { best = p; bestPoeng = poeng; }
    }
  }
  return bestPoeng >= 50 ? best : null;
}

function fraBibliotek(b, brukernavn) {
  return {
    norskNavn: stor(brukernavn) || b.navn,
    latinskNavn: b.latin,
    wikiSøk: b.navn,
    alternativer: [],
    herdighet: b.herdighet,
    plassering: b.plassering,
    jord: b.jord,
    vanning: b.vanning,
    "gjødsling": b["gjødsling"],
    "beskjæring": b["beskjæring"],
    vinterdekking: b.vinterdekking,
    sykdommer: b.sykdommer,
    sesongoppgaver: b.oppgaver.map((o) => ({ ...o })),
  };
}

/* ────────────────────────────────────────────────────────────
   JSON-parsing: strip kodefences, reparer avkuttede svar
   ──────────────────────────────────────────────────────────── */
function reparerJson(s) {
  let iStreng = false, escape = false;
  const stabel = [];
  let trygg = -1, stabelVedTrygg = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (iStreng) {
      if (escape) escape = false;
      else if (c === "\\") escape = true;
      else if (c === '"') iStreng = false;
      continue;
    }
    if (c === '"') { iStreng = true; continue; }
    if (c === "{" || c === "[") { stabel.push(c === "{" ? "}" : "]"); continue; }
    if (c === "}" || c === "]") {
      stabel.pop();
      trygg = i + 1;
      stabelVedTrygg = stabel.slice();
      continue;
    }
    if (c === ",") { trygg = i; stabelVedTrygg = stabel.slice(); }
  }
  if (trygg < 0) throw new Error("ufullstendig");
  let ut = s.slice(0, trygg).replace(/,\s*$/, "");
  while (stabelVedTrygg.length) ut += stabelVedTrygg.pop();
  return ut;
}

function hentJson(rå) {
  let s = String(rå || "").trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = s.indexOf("{");
  if (start === -1) throw new Error("Svaret inneholdt ingen JSON.");
  const kandidat = s.slice(start);
  const slutt = kandidat.lastIndexOf("}");
  if (slutt > 0) {
    try { return JSON.parse(kandidat.slice(0, slutt + 1)); } catch (e) { /* prøv reparasjon */ }
  }
  try { return JSON.parse(reparerJson(kandidat)); }
  catch (e) { throw new Error("Klarte ikke å tolke svaret som JSON."); }
}

/* ────────────────────────────────────────────────────────────
   Wikipedia-lenke per plante
   ──────────────────────────────────────────────────────────── */
function wikiUrl(p) {
  const term = (p && (p.wikiSøk || p.norskNavn)) || "";
  return "https://no.wikipedia.org/w/index.php?search=" + encodeURIComponent(term);
}

function WikiLenke({ plante }) {
  return (
    <a href={wikiUrl(plante)} target="_blank" rel="noreferrer"
      className="inline-flex min-h-[44px] items-center gap-1.5 text-sm underline"
      style={{ color: C.mose }}>
      <ExternalLink size={13} /> Les om planten på Wikipedia
    </a>
  );
}

/* ────────────────────────────────────────────────────────────
   Hagekartet – skjematisk kart med zoom, panorering og nåler
   ──────────────────────────────────────────────────────────── */
function klem(v, lav, høy) { return Math.max(lav, Math.min(høy, v)); }

/* Flere punkter per plante. Eldre planter med ett enkelt
   posisjonsfelt leses som en liste med ett punkt. */
function plantePunkter(p) {
  if (!p) return [];
  if (Array.isArray(p.punkter)) return p.punkter.filter((pt) => pt && typeof pt.x === "number");
  if (p.posisjon && typeof p.posisjon.x === "number") return [p.posisjon];
  return [];
}

const PUNKTFARGER = ["#FFFFFF", "#B08A3E", "#A25F6B", "#C0392B", "#2E6FA8", "#7D4FA0", "#2F9E93", "#DD7A2E"];
const STANDARDFARGE = "#A25F6B";

function planteFarge(p) {
  return (p && p.farge) || STANDARDFARGE;
}

function FargeVelger({ verdi, sett }) {
  return (
    <div>
      <Etikett>Farge på punktene</Etikett>
      <div className="flex flex-wrap gap-2">
        {PUNKTFARGER.map((f) => {
          const valgt = f === verdi;
          return (
            <button key={f} type="button" onClick={() => sett(f)}
              className="flex h-9 w-9 items-center justify-center rounded-full border-2"
              style={{ borderColor: valgt ? C.skog : C.kant, background: "#FFFFFF" }}
              title="Velg farge">
              <span className="h-5 w-5 rounded-full border"
                style={{ background: f, borderColor: "rgba(35,41,34,0.35)" }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* Flyfoto av hagen – bakt inn i appen slik at kartet alltid er med */
const KART_B = 100;
const KART_H = 159.4;
const KARTBILDE = ""; /* Flyfotoet er fjernet fra referansen (privat bilde). I 2.0 laster hver husstand opp sitt eget. */

function HageKartBakgrunn() {
  return (
    <image href={KARTBILDE} x="0" y="0" width={KART_B} height={KART_H}
      preserveAspectRatio="none" />
  );
}

function KartMerke({ x, y, uthevet = false, størrelse = 0.85, farge = STANDARDFARGE }) {
  const s = størrelse;
  return (
    <g transform={`translate(${x},${y})`} style={{ pointerEvents: "none" }}>
      <circle r={s * 1.45} fill="#FFFFFF" opacity="0.92" />
      {uthevet && (
        <circle r={s * 1.95} fill="none" stroke={C.skog} strokeWidth={s * 0.3} />
      )}
      {[0, 72, 144, 216, 288].map((v) => (
        <ellipse key={v} cx="0" cy={-s * 0.5} rx={s * 0.36} ry={s * 0.52}
          fill={farge} stroke="rgba(35,41,34,0.4)" strokeWidth={s * 0.07}
          transform={`rotate(${v})`} />
      ))}
      <circle r={s * 0.26} fill={C.skog} />
    </g>
  );
}

function Hagekart({ markører = [], vedTapp, vedVelgMarkør }) {
  const [zoom, setZoom] = useState(1);
  const [senter, setSenter] = useState({ x: KART_B / 2, y: KART_H / 2 });
  const svgRef = useRef(null);
  const peker = useRef(null);         // dra med én finger
  const pekere = useRef(new Map());   // alle aktive fingre
  const knip = useRef(null);          // pågående kniping med to fingre
  const håndtert = useRef(0);         // når pekerhendelser sist tok seg av et tapp

  const vbB = KART_B / zoom;
  const vbH = KART_H / zoom;
  const cx = klem(senter.x, vbB / 2, KART_B - vbB / 2);
  const cy = klem(senter.y, vbH / 2, KART_H - vbH / 2);

  function svgPunkt(p) {
    const svg = svgRef.current;
    if (!svg || !svg.getScreenCTM) return null;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const pt = svg.createSVGPoint();
    pt.x = p.clientX; pt.y = p.clientY;
    const r = pt.matrixTransform(m.inverse());
    return { x: r.x, y: r.y };
  }

  /* Felles for pekerhendelser og klikk-reserven */
  function håndterTapp(e) {
    const punkt = svgPunkt(e);
    if (!punkt) return;
    if (vedVelgMarkør) {
      let nærmest = null, minst = Infinity;
      for (const m of markører) {
        const d = Math.hypot(m.x - punkt.x, m.y - punkt.y);
        if (d < minst) { minst = d; nærmest = m; }
      }
      if (nærmest && minst <= Math.max(4, 6 / zoom)) { vedVelgMarkør(nærmest.id); return; }
      vedVelgMarkør(null);
    }
    if (vedTapp && punkt.x >= 0 && punkt.x <= KART_B && punkt.y >= 0 && punkt.y <= KART_H) {
      vedTapp({ x: Math.round(punkt.x * 10) / 10, y: Math.round(punkt.y * 10) / 10 }, zoom);
    }
  }

  function ned(e) {
    /* Første finger i en ny gest nullstiller alt — en tapt
       pointerup fra forrige gest kan da aldri blokkere plassering */
    if (e.isPrimary) {
      pekere.current.clear();
      knip.current = null;
      peker.current = null;
    }
    if (e.currentTarget.setPointerCapture) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* uvesentlig */ }
    }
    pekere.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pekere.current.size === 2) {
      const par = [...pekere.current.values()];
      const a = par[0], b = par[1];
      knip.current = {
        d0: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1),
        zoom0: zoom,
        midSvg: svgPunkt({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }),
      };
      peker.current = null;
    } else if (pekere.current.size === 1) {
      peker.current = { sx: e.clientX, sy: e.clientY, start: { x: cx, y: cy }, flyttet: false };
    }
  }

  function flytt(e) {
    if (pekere.current.has(e.pointerId)) {
      pekere.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (knip.current && pekere.current.size >= 2 && svgRef.current) {
      const par = [...pekere.current.values()];
      const a = par[0], b = par[1];
      const d = Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1);
      const nyZoom = klem(knip.current.zoom0 * (d / knip.current.d0), 1, 5);
      const rekt = svgRef.current.getBoundingClientRect();
      const fx = ((a.x + b.x) / 2 - rekt.left) / rekt.width;
      const fy = ((a.y + b.y) / 2 - rekt.top) / rekt.height;
      const mid = knip.current.midSvg;
      if (mid) {
        setSenter({
          x: mid.x - (fx - 0.5) * (KART_B / nyZoom),
          y: mid.y - (fy - 0.5) * (KART_H / nyZoom),
        });
      }
      setZoom(nyZoom);
      return;
    }
    const p = peker.current;
    if (!p || !svgRef.current) return;
    if (Math.abs(e.clientX - p.sx) + Math.abs(e.clientY - p.sy) > 7) p.flyttet = true;
    if (!p.flyttet) return;
    const rekt = svgRef.current.getBoundingClientRect();
    const dx = (e.clientX - p.sx) * (vbB / rekt.width);
    const dy = (e.clientY - p.sy) * (vbH / rekt.height);
    setSenter({ x: p.start.x - dx, y: p.start.y - dy });
  }

  function opp(e) {
    pekere.current.delete(e.pointerId);
    håndtert.current = Date.now();
    if (knip.current) {
      if (pekere.current.size < 2) {
        knip.current = null;
        const rest = [...pekere.current.values()][0];
        peker.current = rest
          ? { sx: rest.x, sy: rest.y, start: { x: cx, y: cy }, flyttet: true }
          : null;
      }
      return; // kniping skal aldri plassere eller velge
    }
    const p = peker.current;
    peker.current = null;
    if (!p || p.flyttet) return;
    håndterTapp(e);
  }

  function avbryt(e) {
    pekere.current.delete(e.pointerId);
    if (pekere.current.size < 2) knip.current = null;
    if (pekere.current.size === 0) peker.current = null;
  }

  /* Reserve: i miljøer der pekerhendelser ikke når frem,
     plasserer et vanlig klikk. Ellers er den alltid stille. */
  function klikk(e) {
    if (Date.now() - håndtert.current < 600) return;
    håndterTapp(e);
  }

  const zoomKnapp = {
    className: "flex h-9 w-9 items-center justify-center rounded-full border",
    style: { borderColor: C.kant, background: "#FFFFFF", color: C.skog },
  };

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <button type="button" onClick={() => setZoom((z) => klem(z * 1.5, 1, 5))}
          {...zoomKnapp} title="Zoom inn"><ZoomIn size={15} /></button>
        <button type="button" onClick={() => setZoom((z) => klem(z / 1.5, 1, 5))}
          {...zoomKnapp} title="Zoom ut"><ZoomOut size={15} /></button>
        <button type="button" onClick={() => { setZoom(1); setSenter({ x: KART_B / 2, y: KART_H / 2 }); }}
          className="rounded-full border px-3 py-1.5 text-xs"
          style={{ borderColor: C.kant, background: "#FFFFFF", color: C.dempet }}>
          Nullstill
        </button>
        <span className="ml-auto font-mono text-xs" style={{ color: C.dempet }}>
          {zoom.toFixed(1).replace(".", ",")}×
        </span>
      </div>
      <div className="overflow-hidden rounded-xl border" style={{ borderColor: C.kant }}>
        <svg ref={svgRef} viewBox={`${cx - vbB / 2} ${cy - vbH / 2} ${vbB} ${vbH}`}
          style={{ width: "100%", aspectRatio: `${KART_B} / ${KART_H}`, touchAction: "none",
            display: "block", cursor: vedTapp ? "crosshair" : "grab" }}
          onPointerDown={ned} onPointerMove={flytt} onPointerUp={opp}
          onPointerCancel={avbryt} onLostPointerCapture={avbryt} onClick={klikk}>
          <HageKartBakgrunn />
          {markører.map((m) => (
            <KartMerke key={m.id} x={m.x} y={m.y} uthevet={m.uthevet} farge={m.farge}
              størrelse={klem(0.9 / Math.sqrt(zoom), 0.45, 0.9)} />
          ))}
        </svg>
      </div>
    </div>
  );
}

function KartModal({ tittel, punkter, farge, kanRedigere, vedLagre, lukk }) {
  const [pkt, setPkt] = useState(() => (Array.isArray(punkter) ? punkter.map((p) => ({ ...p })) : []));
  const [valgtFarge, setValgtFarge] = useState(farge || STANDARDFARGE);

  function tapp(punkt, zoom) {
    const terskel = Math.max(1.2, 3 / (zoom || 1));
    const treff = pkt.findIndex((p) => Math.hypot(p.x - punkt.x, p.y - punkt.y) <= terskel);
    if (treff >= 0) setPkt(pkt.filter((_, i) => i !== treff));
    else setPkt(pkt.concat([punkt]));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(35,41,34,0.45)" }}>
      <div className="max-h-full w-full overflow-y-auto rounded-t-3xl" style={{ background: C.kort }}>
        <div className="sticky top-0 flex items-center justify-between border-b px-4 py-3"
          style={{ background: C.kort, borderColor: C.kant }}>
          <h3 className="font-serif text-lg" style={{ color: C.skog }}>{tittel}</h3>
          <button type="button" onClick={lukk} className="rounded-full p-2" style={{ color: C.dempet }} title="Lukk">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3 p-4 pb-8">
          {kanRedigere ? (
            <>
              <p className="text-sm leading-relaxed" style={{ color: C.dempet }}>
                Trykk på flyfotoet for hvert sted planten står — trykk på et punkt for å fjerne det.
                Dra for å flytte utsnittet, zoom med to fingre eller knappene.
              </p>
              <Knapp onClick={() => vedLagre({ punkter: pkt, farge: valgtFarge })} className="w-full">
                <Save size={16} /> Lagre plasseringen
              </Knapp>
              <FargeVelger verdi={valgtFarge} sett={setValgtFarge} />
              <div className="flex items-center gap-2">
                <Knapp variant="sekundar" onClick={() => setPkt(pkt.slice(0, -1))}
                  disabled={pkt.length === 0} className="flex-1">
                  Angre siste
                </Knapp>
                <Knapp variant="fare" onClick={() => setPkt([])}
                  disabled={pkt.length === 0} className="flex-1">
                  <Trash2 size={15} /> Fjern alle
                </Knapp>
              </div>
              <div className="font-mono text-xs uppercase tracking-widest" style={{ color: C.dempet }}>
                {pkt.length === 0 ? "Ingen punkter" : pkt.length === 1 ? "1 punkt" : `${pkt.length} punkter`}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm leading-relaxed" style={{ color: C.dempet }}>
                Dra for å flytte utsnittet, zoom med to fingre eller knappene.
              </p>
              <Knapp variant="sekundar" onClick={lukk} className="w-full">Lukk</Knapp>
            </>
          )}
          <Hagekart
            markører={pkt.map((p, i) => ({ id: "p" + i, x: p.x, y: p.y, farge: valgtFarge }))}
            vedTapp={kanRedigere ? tapp : undefined}
          />
        </div>
      </div>
    </div>
  );
}

/* Knapperad for å velge/endre/fjerne punkter i skjemaer */
function PlasseringsVelger({ punkter, farge, sett, navn }) {
  const [åpen, setÅpen] = useState(false);
  const antall = Array.isArray(punkter) ? punkter.length : 0;
  return (
    <div>
      <Etikett>Plassering på hagekartet (valgfritt)</Etikett>
      <div className="flex items-center gap-3">
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
          style={{ background: antall > 0 ? (farge || STANDARDFARGE) : "#E9EDE2",
            borderColor: "rgba(35,41,34,0.3)" }} />
        <span className="min-w-0 flex-1 text-sm" style={{ color: antall > 0 ? C.tekst : C.dempet }}>
          {antall === 0 ? "Ikke plassert på kartet" : antall === 1 ? "1 punkt på kartet" : `${antall} punkter på kartet`}
        </span>
        <button type="button" onClick={() => setÅpen(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium active:opacity-75"
          style={{ background: "transparent", color: C.skog, borderColor: C.kant }}>
          <KartIkon size={16} /> {antall > 0 ? "Endre" : "Plasser på kartet"}
        </button>
        {antall > 0 && (
          <button type="button" onClick={() => sett({ punkter: [], farge: farge || STANDARDFARGE })}
            className="rounded-full p-2" style={{ color: C.dempet }} title="Fjern alle punktene">
            <X size={16} />
          </button>
        )}
      </div>
      {åpen && (
        <KartModal
          tittel={navn ? `Plasser ${navn}` : "Plasser planten"}
          punkter={punkter}
          farge={farge}
          kanRedigere
          vedLagre={(v) => { sett(v); setÅpen(false); }}
          lukk={() => setÅpen(false)}
        />
      )}
    </div>
  );
}
/* ────────────────────────────────────────────────────────────
   Lagring: delt hage + hjerter + hvem jeg er
   ──────────────────────────────────────────────────────────── */
const minne = {};

async function lesRå(nøkkel, delt) {
  if (typeof window === "undefined" || !window.storage) return minne[nøkkel] || null;
  try {
    const r = await window.storage.get(nøkkel, delt);
    return r && r.value ? JSON.parse(r.value) : null;
  } catch (e) {
    return null;
  }
}

async function skrivRå(nøkkel, verdi, delt) {
  minne[nøkkel] = verdi;
  if (typeof window === "undefined" || !window.storage) return false;
  try {
    const r = await window.storage.set(nøkkel, JSON.stringify(verdi), delt);
    return !!r;
  } catch (e) {
    return false;
  }
}

function normaliser(v) {
  if (Array.isArray(v)) {
    return {
      planter: v.filter((p) => p && p.id).map((p) => ({
        ...p,
        opprettet: p.opprettet || p.lagtTil || new Date(0).toISOString(),
        endret: p.endret || p.lagtTil || new Date(0).toISOString(),
      })),
      slettet: [],
      sistLagret: null,
    };
  }
  if (v && typeof v === "object") {
    return {
      planter: Array.isArray(v.planter) ? v.planter.filter((p) => p && p.id) : [],
      slettet: Array.isArray(v.slettet) ? v.slettet : [],
      sistLagret: v.sistLagret || null,
    };
  }
  return { planter: [], slettet: [], sistLagret: null };
}

function flett(a, b) {
  const slettet = {};
  [].concat(a.slettet || [], b.slettet || []).forEach((t) => {
    if (!t) return;
    const id = t.id || t;
    const tid = t.tidspunkt || "";
    if (!(id in slettet) || tid > slettet[id]) slettet[id] = tid;
  });

  const kart = {};
  [].concat(a.planter || [], b.planter || []).forEach((p) => {
    if (!p || !p.id || p.id in slettet) return;
    const eks = kart[p.id];
    if (!eks || String(p.endret || "") > String(eks.endret || "")) kart[p.id] = p;
  });

  const grense = new Date(Date.now() - 90 * 864e5).toISOString();
  const slettetListe = Object.keys(slettet)
    .filter((id) => !slettet[id] || slettet[id] > grense)
    .map((id) => ({ id, tidspunkt: slettet[id] }));

  const planter = Object.keys(kart).map((id) => kart[id])
    .sort((x, y) => String(x.opprettet || "").localeCompare(String(y.opprettet || "")));

  const stempler = [a.sistLagret, b.sistLagret].filter(Boolean)
    .sort((x, y) => String(x.tidspunkt || "").localeCompare(String(y.tidspunkt || "")));
  const sistLagret = stempler.length ? stempler[stempler.length - 1] : null;

  return { planter, slettet: slettetListe, sistLagret };
}

function byteStørrelse(obj) {
  try { return new Blob([JSON.stringify(obj)]).size; } catch (e) { return 0; }
}

/* ────────────────────────────────────────────────────────────
   iCalendar – oktett-bretting så æøå ikke knekker linjegrensen
   ──────────────────────────────────────────────────────────── */
const pad = (n) => String(n).padStart(2, "0");
const datoStr = (y, m, d) => `${y}${pad(m)}${pad(d)}`;

function nesteDag(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return datoStr(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function esc(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function brett(linje) {
  const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
  const bytelengde = (t) => (enc ? enc.encode(t).length : t.length);
  if (bytelengde(linje) <= 74) return linje;
  const deler = [];
  let gjeldende = "";
  let bytes = 0;
  for (const tegn of linje) {
    const b = bytelengde(tegn);
    if (bytes + b > 74) {
      deler.push(gjeldende);
      gjeldende = " ";
      bytes = 1;
    }
    gjeldende += tegn;
    bytes += b;
  }
  if (gjeldende.trim().length) deler.push(gjeldende);
  return deler.join("\r\n");
}

function nåStempel() {
  const d = new Date();
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

function lagIcs(rader, år) {
  const stempel = nåStempel();
  const linjer = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hagen min//Skjotselsplan//NO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Hagen min – skjøtselsplan",
    "X-WR-TIMEZONE:Europe/Oslo",
  ];

  rader.forEach((rad, i) => {
    const plante = rad.plante;
    const oppgave = rad.oppgave;
    const { fra, til } = vindu(oppgave);
    const gjentas = String(oppgave.gjentas || "årlig").toLowerCase();
    const mnds = månedsliste(fra, til);

    let rrule = "RRULE:FREQ=YEARLY";
    if (gjentas.indexOf("måned") === 0 || gjentas.indexOf("maned") === 0 || gjentas.indexOf("monthly") === 0) {
      rrule = `RRULE:FREQ=MONTHLY;BYMONTH=${mnds.join(",")}`;
    } else if (gjentas.indexOf("uke") === 0 || gjentas.indexOf("veke") === 0 || gjentas.indexOf("weekly") === 0) {
      rrule = `RRULE:FREQ=WEEKLY;BYMONTH=${mnds.join(",")}`;
    }

    const navn = plante.norskNavn || "Plante";
    const summary = `${oppgave.oppgave || "Hageoppgave"} – ${navn}`;
    const beskrivelse = [
      plante.latinskNavn ? `Plante: ${navn} (${plante.latinskNavn})` : `Plante: ${navn}`,
      plante.sted ? `Sted i hagen: ${plante.sted}` : null,
      `Periode: ${periodeTekst(oppgave)}`,
      `Gjentas: ${oppgave.gjentas || "årlig"}`,
      oppgave.notat ? `Notat: ${oppgave.notat}` : null,
      plante.herdighet ? `Herdighet: ${plante.herdighet}` : null,
      "Lagt inn fra Hagen min.",
    ].filter(Boolean).join("\n");

    linjer.push("BEGIN:VEVENT");
    linjer.push(`UID:hagen-${plante.id}-${oppgave.id || i}-${år}@hagen-min`);
    linjer.push(`DTSTAMP:${stempel}`);
    linjer.push(`DTSTART;VALUE=DATE:${datoStr(år, fra, 1)}`);
    linjer.push(`DTEND;VALUE=DATE:${nesteDag(år, fra, 1)}`);
    linjer.push(rrule);
    linjer.push(`SUMMARY:${esc(summary)}`);
    linjer.push(`DESCRIPTION:${esc(beskrivelse)}`);
    if (plante.sted) linjer.push(`LOCATION:${esc(plante.sted)}`);
    linjer.push(`CATEGORIES:${esc(typeFor(oppgave).navn)}`);
    linjer.push("TRANSP:TRANSPARENT");
    linjer.push("BEGIN:VALARM");
    linjer.push("ACTION:DISPLAY");
    linjer.push(`DESCRIPTION:${esc(summary)}`);
    linjer.push("TRIGGER:-PT9H");
    linjer.push("END:VALARM");
    linjer.push("END:VEVENT");
  });

  linjer.push("END:VCALENDAR");
  return linjer.map(brett).join("\r\n") + "\r\n";
}

function lastNedTekst(innhold, filnavn) {
  const blob = new Blob([innhold], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filnavn;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ────────────────────────────────────────────────────────────
   Excel-eksport – tre ark via SheetJS
   ──────────────────────────────────────────────────────────── */
function lagExcel(utvalg, planterIUtvalg, filnavn) {
  const wb = XLSX.utils.book_new();

  const planRader = [["Plante", "Sted", "Oppgave", "Type", "Fra", "Til", "Gjentas", "Notat"]];
  utvalg.forEach((r) => {
    const { fra, til } = vindu(r.oppgave);
    planRader.push([
      r.plante.norskNavn || "",
      r.plante.sted || "",
      r.oppgave.oppgave || "",
      typeFor(r.oppgave).navn,
      MÅNEDER[fra - 1],
      MÅNEDER[til - 1],
      r.oppgave.gjentas || "årlig",
      r.oppgave.notat || "",
    ]);
  });
  const ws1 = XLSX.utils.aoa_to_sheet(planRader);
  ws1["!cols"] = [{ wch: 22 }, { wch: 16 }, { wch: 36 }, { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 44 }];
  ws1["!freeze"] = { xSplit: 0, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws1, "Skjøtselsplan");

  const planteRader = [["Navn", "Latinsk navn", "Sted", "Plantedato", "Herdighet", "Plassering",
    "Jord", "Vanning", "Gjødsling", "Beskjæring", "Vinterdekking", "Sykdommer", "Notater", "Lagt til av"]];
  planterIUtvalg.forEach((p) => {
    const b = p["beskjæring"];
    planteRader.push([
      p.norskNavn || "", p.latinskNavn || "", p.sted || "", p.plantedato || "",
      p.herdighet || "", p.plassering || "", p.jord || "", p.vanning || "",
      p["gjødsling"] || "",
      b ? [b["når"], b.hvordan].filter(Boolean).join(" — ") : "",
      p.vinterdekking || "", p.sykdommer || "", p.notater || "", p.lagtTilAv || "",
    ]);
  });
  const ws2 = XLSX.utils.aoa_to_sheet(planteRader);
  ws2["!cols"] = planteRader[0].map((_, i) => ({ wch: i < 4 ? 18 : 30 }));
  ws2["!freeze"] = { xSplit: 0, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws2, "Planter");

  const kolonner = MÅNEDER.map((_, i) =>
    utvalg.filter((r) => iMåned(r.oppgave, i + 1))
      .map((r) => `${r.plante.norskNavn}: ${r.oppgave.oppgave}`)
  );
  const maksRader = Math.max(0, ...kolonner.map((k) => k.length));
  const årRader = [MÅNEDER.map((m) => stor(m))];
  for (let rad = 0; rad < maksRader; rad++) {
    årRader.push(kolonner.map((k) => k[rad] || ""));
  }
  const ws3 = XLSX.utils.aoa_to_sheet(årRader);
  ws3["!cols"] = MÅNEDER.map(() => ({ wch: 30 }));
  ws3["!freeze"] = { xSplit: 0, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws3, "Årsoversikt");

  XLSX.writeFile(wb, filnavn);
}

/* ────────────────────────────────────────────────────────────
   AI-oppslag – tillegg når biblioteket ikke treffer
   ──────────────────────────────────────────────────────────── */
const SKJEMA = `{
 "norskNavn": "",
 "latinskNavn": "",
 "alternativer": ["norsk navn (latinsk navn)"],
 "herdighet": "",
 "plassering": "",
 "jord": "",
 "vanning": "",
 "gjødsling": "",
 "beskjæring": { "når": "", "hvordan": "" },
 "vinterdekking": "",
 "sykdommer": "",
 "sesongoppgaver": [
   { "oppgave": "", "månedFra": 1, "månedTil": 12, "gjentas": "årlig|månedlig|ukentlig", "notat": "" }
 ]
}`;

const SYSTEM = `Du er agronom og hagebruksrådgiver med spesialkompetanse på norsk klima. Legg alltid norske forhold til grunn: herdighetssonene H1–H8, vekstsesong omtrent april–oktober, frost fra oktober til april i store deler av landet.

Brukeren oppgir et plantenavn. Tolk det velvillig; er navnet flertydig eller upresist, velg den mest sannsynlige hageplanten i Norge og før 1–3 andre kandidater i "alternativer" som "norsk navn (latinsk navn)". Ellers skal "alternativer" være en tom liste.

Svar KUN med rå JSON etter dette skjemaet. Ingen markdown, ingen kodefences, ingen tekst før eller etter objektet:
${SKJEMA}

Regler:
- All tekst på norsk bokmål. Maks 200 tegn per verdi.
- "herdighet": oppgi norsk sone, f.eks. "H4–H6".
- "sesongoppgaver": ABSOLUTT MINIMUM. Ta bare med stell planten tar skade av å ikke få. En robust plante kan ha 0–2 oppgaver; en krevende noen flere. Aldri avblomstring, luking, generell inspeksjon eller kosmetisk stell. Slå nærliggende oppgaver sammen til én. månedFra og månedTil er tall 1–12, sortert etter månedFra, tilpasset norsk sesong.`;

async function lagSkjøtselAI(navn) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODELL,
      max_tokens: 1000,
      system: SYSTEM,
      messages: [{
        role: "user",
        content: `Plantenavn: ${navn}\n\nLag minimum skjøtselsplan. Svar kun med JSON.`,
      }],
    }),
  });

  if (!res.ok) throw new Error("utilgjengelig");

  const data = await res.json();
  const tekstsvar = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  return { json: hentJson(tekstsvar), avkuttet: data.stop_reason === "max_tokens" };
}

/* ────────────────────────────────────────────────────────────
   Byggeklosser
   ──────────────────────────────────────────────────────────── */
function Kort({ children, className = "", style = {} }) {
  return (
    <div className={`rounded-2xl border ${className}`}
      style={{ background: C.kort, borderColor: C.kant, ...style }}>
      {children}
    </div>
  );
}

function Knapp({ children, onClick, variant = "primar", disabled, className = "", tittel }) {
  const stiler = {
    primar: { background: C.skog, color: "#F4F7EF", borderColor: C.skog },
    sekundar: { background: "transparent", color: C.skog, borderColor: C.kant },
    fare: { background: "transparent", color: C.varsel, borderColor: "#E4D3CB" },
    fylt: { background: C.mose, color: "#FBFCF7", borderColor: C.mose },
    rose: { background: C.rose, color: "#FDF7F8", borderColor: C.rose },
  };
  return (
    <button
      type="button"
      title={tittel}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${disabled ? "opacity-40" : "active:opacity-75"} ${className}`}
      style={stiler[variant]}
    >
      {children}
    </button>
  );
}

function Etikett({ children }) {
  return (
    <div className="mb-1 text-xs font-medium uppercase tracking-widest" style={{ color: C.dempet }}>
      {children}
    </div>
  );
}

function Felt({ label, verdi, sett, plassholder, type = "text", flerlinje, rader = 3 }) {
  const felles = {
    value: verdi || "",
    onChange: (e) => sett(e.target.value),
    placeholder: plassholder,
    className: "w-full rounded-xl border px-3 py-2.5 text-base outline-none",
    style: { background: "#FFFFFF", borderColor: C.kant, color: C.tekst },
  };
  return (
    <label className="block">
      {label ? <Etikett>{label}</Etikett> : null}
      {flerlinje ? <textarea rows={rader} {...felles} /> : <input type={type} {...felles} />}
    </label>
  );
}

function MndVelger({ verdi, sett }) {
  return (
    <select value={verdi} onChange={(e) => sett(Number(e.target.value))}
      className="rounded-xl border px-2 py-2 text-sm outline-none"
      style={{ borderColor: C.kant, background: "#fff", color: C.tekst }}>
      {MÅNEDER.map((m, i) => <option key={m} value={i + 1}>{stor(m)}</option>)}
    </select>
  );
}

function Rad({ tittel, verdi }) {
  if (!verdi) return null;
  return (
    <div className="border-t py-2.5" style={{ borderColor: C.kant }}>
      <div className="text-xs font-medium uppercase tracking-widest" style={{ color: C.dempet }}>{tittel}</div>
      <div className="mt-0.5 text-sm leading-relaxed" style={{ color: C.tekst }}>{verdi}</div>
    </div>
  );
}

function Avkrysning({ merket, sett, children }) {
  return (
    <button
      type="button"
      onClick={() => sett(!merket)}
      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm"
      style={{
        borderColor: merket ? C.mose : C.kant,
        background: merket ? "#EDF2EA" : "#FFFFFF",
        color: C.tekst,
      }}
    >
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
        style={{ borderColor: merket ? C.mose : C.kant, background: merket ? C.mose : "#fff" }}>
        {merket ? <Check size={12} color="#fff" /> : null}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}

function Miniatyr({ navn, størrelse = "h-14 w-14", blomstStr = 26 }) {
  return (
    <div className={`${størrelse} flex shrink-0 items-center justify-center rounded-xl`} style={{ background: "#E9EDE2" }}>
      <Blomst size={blomstStr} color={medaljongFarge(navn)} />
    </div>
  );
}

function BlomsterLaster({ tekst }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8">
      <div className="blomstre"><Blomst size={44} /></div>
      <div className="text-sm" style={{ color: C.dempet }}>{tekst}</div>
    </div>
  );
}

function KildeMerke({ kilde }) {
  if (kilde === "bibliotek") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
        style={{ background: "#E3EDE1", color: C.skog }}>
        <BookOpen size={11} /> Fra plantebiblioteket
      </span>
    );
  }
  if (kilde === "ai") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
        style={{ background: "#EDEFE7", color: C.dempet }}>
        <Sparkles size={11} /> AI-forslag
      </span>
    );
  }
  return null;
}

/* ────────────────────────────────────────────────────────────
   Hvem er du?
   ──────────────────────────────────────────────────────────── */
function NavneVelger({ velg, kanLukkes, lukk }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6"
      style={{ background: "rgba(35,41,34,0.5)" }}>
      <Kort className="w-full max-w-sm p-5 text-center">
        <Blomst size={36} className="mx-auto" />
        <h2 className="mt-3 font-serif text-xl" style={{ color: C.skog }}>Hvem er du?</h2>
        <p className="mt-1 text-sm" style={{ color: C.dempet }}>
          Hagen er felles — navnet ditt vises på plantene du legger til og endrer.
        </p>
        <div className="mt-4 space-y-2">
          {NAVN.map((n) => (
            <Knapp key={n} onClick={() => velg(n)} className="w-full">Jeg er {n}</Knapp>
          ))}
        </div>
        {kanLukkes && (
          <button type="button" onClick={lukk} className="mt-3 text-sm underline" style={{ color: C.dempet }}>
            Avbryt
          </button>
        )}
      </Kort>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Manuelt skjema – virker alltid, uansett plan
   ──────────────────────────────────────────────────────────── */
function ManuellSkjema({ startNavn, startSted, startPunkter, startFarge, melding, vedLagre, vedAvbryt }) {
  const [navn, setNavn] = useState(startNavn || "");
  const [latin, setLatin] = useState("");
  const [sted, setSted] = useState(startSted || "");
  const [dato, setDato] = useState("");
  const [notater, setNotater] = useState("");
  const [punkter, setPunkter] = useState(startPunkter || []);
  const [farge, setFarge] = useState(startFarge || STANDARDFARGE);
  const [oppgaver, setOppgaver] = useState([]);
  const [feil, setFeil] = useState("");

  function nyOppgave() {
    setOppgaver(oppgaver.concat([{ id: uid(), oppgave: "", månedFra: 5, månedTil: 5, gjentas: "årlig", notat: "" }]));
  }

  function settOppgave(i, felt, v) {
    setOppgaver(oppgaver.map((o, k) => (k === i ? { ...o, [felt]: v } : o)));
  }

  function lagre() {
    if (navn.trim().length < 2) {
      setFeil("Planten trenger et navn.");
      return;
    }
    vedLagre({
      id: uid(),
      norskNavn: stor(navn),
      latinskNavn: latin.trim(),
      alternativer: [],
      herdighet: "", plassering: "", jord: "", vanning: "",
      "gjødsling": "", "beskjæring": null, vinterdekking: "", sykdommer: "",
      sesongoppgaver: oppgaver.filter((o) => o.oppgave.trim().length > 1),
      punkter,
      farge,
      wikiSøk: stor(navn),
      sted: sted.trim(),
      plantedato: dato,
      notater: notater.trim(),
    });
  }

  return (
    <Kort className="p-4">
      <div className="flex items-center gap-2">
        <PenLine size={18} color={C.mose} />
        <h3 className="font-serif text-lg" style={{ color: C.skog }}>Legg inn planten selv</h3>
      </div>
      {melding && (
        <div className="mt-2 rounded-xl px-3 py-2 text-sm" style={{ background: "#F5EBD4", color: "#7A5C1E" }}>
          {melding}
        </div>
      )}
      <div className="mt-3 space-y-3">
        <Felt label="Navn" verdi={navn} sett={setNavn} plassholder="F.eks. krypmispel" />
        <Felt label="Latinsk navn (valgfritt)" verdi={latin} sett={setLatin} />
        <Felt label="Sted i hagen (valgfritt)" verdi={sted} sett={setSted} plassholder="vestvegg, staudebed" />
        <Felt label="Plantedato (valgfritt)" verdi={dato} sett={setDato} type="date" />
        <Felt label="Notater (valgfritt)" verdi={notater} sett={setNotater} flerlinje rader={2} />
        <PlasseringsVelger punkter={punkter} farge={farge}
          sett={(v) => { setPunkter(v.punkter); setFarge(v.farge); }} navn={stor(navn)} />

        <div>
          <Etikett>Oppgaver</Etikett>
          <div className="space-y-2">
            {oppgaver.map((o, i) => (
              <div key={o.id} className="space-y-2 rounded-xl border p-3" style={{ borderColor: C.kant }}>
                <div className="flex items-center gap-2">
                  <input value={o.oppgave} onChange={(e) => settOppgave(i, "oppgave", e.target.value)}
                    placeholder='F.eks. "Beskjær" eller "Gjødsle"'
                    className="w-full rounded-xl border px-3 py-2 text-base outline-none"
                    style={{ background: "#fff", borderColor: C.kant, color: C.tekst }} />
                  <button type="button" onClick={() => setOppgaver(oppgaver.filter((_, k) => k !== i))}
                    className="rounded-full p-2" style={{ color: C.varsel }} title="Fjern oppgaven">
                    <X size={16} />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm" style={{ color: C.dempet }}>
                  <MndVelger verdi={o.månedFra} sett={(v) => settOppgave(i, "månedFra", v)} />
                  <span>til</span>
                  <MndVelger verdi={o.månedTil} sett={(v) => settOppgave(i, "månedTil", v)} />
                  <select value={o.gjentas} onChange={(e) => settOppgave(i, "gjentas", e.target.value)}
                    className="rounded-xl border px-2 py-2 text-sm outline-none"
                    style={{ borderColor: C.kant, background: "#fff", color: C.tekst }}>
                    <option value="årlig">årlig</option>
                    <option value="månedlig">månedlig</option>
                    <option value="ukentlig">ukentlig</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={nyOppgave}
            className="mt-2 inline-flex items-center gap-1 text-sm" style={{ color: C.skog }}>
            <Plus size={14} /> Legg til oppgave
          </button>
        </div>

        {feil && (
          <div className="flex items-start gap-2 rounded-xl px-3 py-2 text-sm"
            style={{ background: "#F5E4DD", color: C.varsel }}>
            <AlertCircle size={16} className="mt-0.5 shrink-0" /> <span>{feil}</span>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-1">
          <Knapp onClick={lagre} className="w-full"><Save size={16} /> Lagre i hagen</Knapp>
          <Knapp onClick={vedAvbryt} variant="sekundar" className="w-full">Avbryt</Knapp>
        </div>
      </div>
    </Kort>
  );
}

/* ────────────────────────────────────────────────────────────
   Fane 1: Legg til plante – bibliotek først, AI som tillegg
   ──────────────────────────────────────────────────────────── */
function LeggTil({ leggTil, gåTilPlanter }) {
  const [navn, setNavn] = useState("");
  const [sted, setSted] = useState("");
  const [punkter, setPunkter] = useState([]);
  const [farge, setFarge] = useState(STANDARDFARGE);
  const [laster, setLaster] = useState(false);
  const [feil, setFeil] = useState("");
  const [svar, setSvar] = useState(null);
  const [kilde, setKilde] = useState("");
  const [avkuttet, setAvkuttet] = useState(false);
  const [visManuell, setVisManuell] = useState(false);
  const [manuellMelding, setManuellMelding] = useState("");
  const [plantedato, setPlantedato] = useState("");
  const [notater, setNotater] = useState("");
  const [lagt, setLagt] = useState(false);

  async function søk() {
    if (navn.trim().length < 2) {
      setFeil("Skriv inn navnet på planten først.");
      return;
    }
    setFeil(""); setSvar(null); setLagt(false); setAvkuttet(false);

    const bib = finnIBibliotek(navn);
    if (bib) {
      setSvar(fraBibliotek(bib, navn.trim()));
      setKilde("bibliotek");
      return;
    }

    setLaster(true);
    try {
      const resultat = await lagSkjøtselAI(navn.trim());
      setSvar(resultat.json);
      setKilde("ai");
      setAvkuttet(resultat.avkuttet);
    } catch (err) {
      setManuellMelding("Planten finnes ikke i biblioteket, og AI-oppslag var ikke tilgjengelig — det krever betalt Claude-plan. Legg den inn selv, så er den like fullverdig i hagen:");
      setVisManuell(true);
    } finally {
      setLaster(false);
    }
  }

  function nullstill() {
    setSvar(null); setNavn(""); setSted(""); setPunkter([]); setFarge(STANDARDFARGE); setKilde("");
    setPlantedato(""); setNotater(""); setLagt(false); setFeil("");
    setVisManuell(false); setManuellMelding("");
  }

  async function lagre() {
    const oppgaver = Array.isArray(svar.sesongoppgaver) ? svar.sesongoppgaver : [];
    await leggTil({
      id: uid(),
      norskNavn: svar.norskNavn || stor(navn) || "Ukjent plante",
      latinskNavn: svar.latinskNavn || "",
      alternativer: Array.isArray(svar.alternativer) ? svar.alternativer : [],
      herdighet: svar.herdighet || "",
      plassering: svar.plassering || "",
      jord: svar.jord || "",
      vanning: svar.vanning || "",
      "gjødsling": svar["gjødsling"] || "",
      "beskjæring": svar["beskjæring"] || null,
      vinterdekking: svar.vinterdekking || "",
      sykdommer: svar.sykdommer || "",
      sesongoppgaver: oppgaver.map((o) => ({ ...o, id: o.id || uid() })),
      punkter,
      farge,
      wikiSøk: svar.wikiSøk || svar.norskNavn || stor(navn),
      sted: sted.trim(),
      plantedato,
      notater: notater.trim(),
    });
    setLagt(true);
  }

  async function lagreManuell(plante) {
    await leggTil(plante);
    setVisManuell(false);
    setLagt(true);
  }

  const alternativer = (svar && Array.isArray(svar.alternativer) ? svar.alternativer : [])
    .map((a) => (typeof a === "string" ? a : [a && a.norskNavn, a && a.latinskNavn].filter(Boolean).join(" – ")))
    .filter(Boolean);
  const oppgaver = svar && Array.isArray(svar.sesongoppgaver) ? svar.sesongoppgaver : [];
  const beskjæring = svar && svar["beskjæring"] ? svar["beskjæring"] : null;

  if (lagt) {
    return (
      <Kort className="p-6 text-center">
        <Blomst size={36} className="mx-auto" />
        <h2 className="mt-3 font-serif text-xl" style={{ color: C.skog }}>Lagt i hagen</h2>
        <p className="mt-1 text-sm" style={{ color: C.dempet }}>
          Husk å trykke Lagre nederst når dere er ferdige.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Knapp onClick={gåTilPlanter} variant="fylt" className="w-full"><Check size={16} /> Se hagen</Knapp>
          <Knapp onClick={nullstill} variant="sekundar" className="w-full"><Plus size={16} /> Legg til en til</Knapp>
        </div>
      </Kort>
    );
  }

  if (visManuell) {
    return (
      <ManuellSkjema
        startNavn={navn}
        startSted={sted}
        startPunkter={punkter}
        startFarge={farge}
        melding={manuellMelding}
        vedLagre={lagreManuell}
        vedAvbryt={() => { setVisManuell(false); setManuellMelding(""); }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {!svar && !laster && (
        <Kort className="p-4">
          <h2 className="font-serif text-xl" style={{ color: C.skog }}>Ny plante</h2>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: C.dempet }}>
            Skriv navnet på planten. Vanlige norske hageplanter finnes i det innebygde biblioteket
            og gir plan umiddelbart — resten slås opp med AI.
          </p>

          <div className="mt-4 space-y-3">
            <Felt label="Navn på planten" verdi={navn} sett={setNavn}
              plassholder='F.eks. "rododendron" eller "klatrerose New Dawn"' />
            <Felt label="Sted i hagen (valgfritt)" verdi={sted} sett={setSted}
              plassholder="vestvegg, staudebed, ved trappa" />
            <PlasseringsVelger punkter={punkter} farge={farge}
              sett={(v) => { setPunkter(v.punkter); setFarge(v.farge); }} navn={stor(navn)} />
          </div>

          <div className="mt-4">
            <Knapp onClick={søk} className="w-full">
              <Search size={16} /> Finn skjøtselsplan
            </Knapp>
            <button type="button" onClick={() => setVisManuell(true)}
              className="mt-3 block w-full text-center text-sm underline" style={{ color: C.dempet }}>
              …eller legg inn planten selv
            </button>
          </div>

          {feil && (
            <div className="mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm"
              style={{ background: "#F5E4DD", color: C.varsel }}>
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> <span>{feil}</span>
            </div>
          )}
        </Kort>
      )}

      {laster && (
        <Kort>
          <BlomsterLaster tekst={`Slår opp ${navn.trim()} …`} />
        </Kort>
      )}

      {svar && (
        <>
          <Kort className="overflow-hidden">
            <div className="flex items-start gap-3 p-4">
              <Miniatyr navn={svar.norskNavn || navn} størrelse="h-16 w-16" blomstStr={30} />
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-2xl leading-tight" style={{ color: C.skog }}>
                  {svar.norskNavn || navn}
                </h2>
                {svar.latinskNavn && (
                  <div className="font-serif text-sm italic" style={{ color: C.bark }}>{svar.latinskNavn}</div>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <KildeMerke kilde={kilde} />
                  {sted && (
                    <span className="inline-flex items-center gap-1 text-xs" style={{ color: C.dempet }}>
                      <MapPin size={12} /> {sted}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {alternativer.length > 0 && (
              <div className="px-4 pb-3">
                <Etikett>Kan også være</Etikett>
                <div className="flex flex-wrap gap-1.5">
                  {alternativer.map((a, i) => (
                    <span key={i} className="rounded-full px-2.5 py-1 text-xs"
                      style={{ background: "#EDEFE7", color: C.dempet }}>{a}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="px-4 pb-4">
              <Rad tittel="Herdighet" verdi={svar.herdighet} />
              <Rad tittel="Plassering" verdi={svar.plassering} />
              <Rad tittel="Jord" verdi={svar.jord} />
              <Rad tittel="Vanning" verdi={svar.vanning} />
              <Rad tittel="Gjødsling" verdi={svar["gjødsling"]} />
              <Rad tittel="Beskjæring"
                verdi={beskjæring ? [beskjæring["når"], beskjæring.hvordan].filter(Boolean).join(" — ") : ""} />
              <Rad tittel="Vinterdekking" verdi={svar.vinterdekking} />
              <Rad tittel="Sykdommer og skadedyr" verdi={svar.sykdommer} />
              <div className="border-t pt-2" style={{ borderColor: C.kant }}>
                <WikiLenke plante={{ wikiSøk: svar.wikiSøk, norskNavn: svar.norskNavn || navn }} />
              </div>
            </div>
          </Kort>

          <Kort className="p-4">
            <h3 className="font-serif text-lg" style={{ color: C.skog }}>
              {oppgaver.length === 0 ? "Ingen faste oppgaver" : "Minimum skjøtsel"}
            </h3>
            {oppgaver.length === 0 ? (
              <p className="mt-1 text-sm leading-relaxed" style={{ color: C.dempet }}>
                Denne planten klarer seg uten fast stell. Den dukker likevel opp i registeret.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {oppgaver.map((o, i) => {
                  const t = typeFor(o);
                  return (
                    <div key={i} className="flex gap-3 rounded-xl border p-3" style={{ borderColor: C.kant }}>
                      <t.Ikon size={16} className="mt-0.5 shrink-0" color={C.mose} />
                      <div className="min-w-0">
                        <div className="text-sm font-medium" style={{ color: C.tekst }}>{o.oppgave}</div>
                        <div className="mt-0.5 font-mono text-xs uppercase tracking-wide" style={{ color: C.bark }}>
                          {periodeTekst(o)} · {o.gjentas || "årlig"}
                        </div>
                        {o.notat && (
                          <div className="mt-1 text-sm leading-relaxed" style={{ color: C.dempet }}>{o.notat}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {avkuttet && (
              <div className="mt-3 text-xs" style={{ color: C.varsel }}>
                Svaret kan være avkortet. Sjekk at listen ser komplett ut.
              </div>
            )}
          </Kort>

          <Kort className="p-4">
            <div className="space-y-3">
              <PlasseringsVelger punkter={punkter} farge={farge}
                sett={(v) => { setPunkter(v.punkter); setFarge(v.farge); }} navn={svar.norskNavn || stor(navn)} />
              <Felt label="Plantedato (valgfritt)" verdi={plantedato} sett={setPlantedato} type="date" />
              <Felt label="Notater (valgfritt)" verdi={notater} sett={setNotater} flerlinje rader={2}
                plassholder="Kjøpt på hagesenteret, gave fra mor …" />
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Knapp onClick={lagre} className="w-full"><Save size={16} /> Legg i hagen</Knapp>
              <Knapp onClick={nullstill} variant="sekundar" className="w-full">Forkast</Knapp>
            </div>
          </Kort>
        </>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Fane 2: Planter
   ──────────────────────────────────────────────────────────── */
function PlanteRedigering({ plante, lukk, lagre, slett }) {
  const [navn, setNavn] = useState(plante.norskNavn || "");
  const [latin, setLatin] = useState(plante.latinskNavn || "");
  const [sted, setSted] = useState(plante.sted || "");
  const [dato, setDato] = useState(plante.plantedato || "");
  const [notater, setNotater] = useState(plante.notater || "");
  const [punkter, setPunkter] = useState(() => plantePunkter(plante).map((p) => ({ ...p })));
  const [farge, setFarge] = useState(planteFarge(plante));
  const [oppgaver, setOppgaver] = useState(
    (Array.isArray(plante.sesongoppgaver) ? plante.sesongoppgaver : []).map((o) => ({ ...o }))
  );
  const [bekreft, setBekreft] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(35,41,34,0.45)" }}>
      <div className="max-h-full w-full overflow-y-auto rounded-t-3xl" style={{ background: C.kort }}>
        <div className="sticky top-0 flex items-center justify-between border-b px-4 py-3"
          style={{ background: C.kort, borderColor: C.kant }}>
          <h3 className="font-serif text-lg" style={{ color: C.skog }}>Rediger plante</h3>
          <button type="button" onClick={lukk} className="rounded-full p-2" style={{ color: C.dempet }} title="Lukk">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 p-4 pb-8">
          <PlasseringsVelger punkter={punkter} farge={farge}
            sett={(v) => { setPunkter(v.punkter); setFarge(v.farge); }} navn={navn} />

          <Felt label="Navn" verdi={navn} sett={setNavn} />
          <Felt label="Latinsk navn" verdi={latin} sett={setLatin} />
          <Felt label="Sted i hagen" verdi={sted} sett={setSted} plassholder="vestvegg, staudebed" />
          <Felt label="Plantedato" verdi={dato} sett={setDato} type="date" />
          <Felt label="Notater" verdi={notater} sett={setNotater} flerlinje rader={3} />

          {oppgaver.length > 0 && (
            <div>
              <Etikett>Oppgaver — fjern det dere ikke vil ha</Etikett>
              <div className="space-y-1.5">
                {oppgaver.map((o, i) => (
                  <div key={o.id || i} className="flex items-center gap-2 rounded-xl border px-3 py-2"
                    style={{ borderColor: C.kant }}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm" style={{ color: C.tekst }}>{o.oppgave}</div>
                      <div className="font-mono text-xs" style={{ color: C.bark }}>{periodeTekst(o)}</div>
                    </div>
                    <button type="button"
                      onClick={() => setOppgaver(oppgaver.filter((_, k) => k !== i))}
                      className="rounded-full p-2" style={{ color: C.varsel }} title="Fjern oppgaven">
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t pt-3" style={{ borderColor: C.kant }}>
            <Knapp onClick={() => lagre({
              ...plante,
              norskNavn: navn.trim() || "Ukjent plante",
              latinskNavn: latin.trim(),
              sted: sted.trim(),
              plantedato: dato,
              notater: notater.trim(),
              punkter,
              farge,
              posisjon: null,
              bilde: null,
              sesongoppgaver: oppgaver,
            })} className="w-full">
              <Save size={16} /> Lagre endringer
            </Knapp>
            {bekreft ? (
              <div className="flex items-center gap-2">
                <Knapp variant="fare" onClick={() => slett(plante.id)} className="flex-1">
                  <Trash2 size={16} /> Slett for godt
                </Knapp>
                <button type="button" onClick={() => setBekreft(false)} className="px-3 text-sm underline"
                  style={{ color: C.dempet }}>Avbryt</button>
              </div>
            ) : (
              <Knapp variant="fare" onClick={() => setBekreft(true)} className="w-full">
                <Trash2 size={16} /> Slett planten
              </Knapp>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlanteKort({ plante, åpneRedigering }) {
  const [åpen, setÅpen] = useState(false);
  const [visKart, setVisKart] = useState(false);
  const oppgaver = Array.isArray(plante.sesongoppgaver) ? plante.sesongoppgaver : [];
  const beskjæring = plante["beskjæring"];
  const historikk = [
    plante.lagtTilAv ? `Lagt til av ${plante.lagtTilAv}` : null,
    plante.sistEndretAv && plante.endret && plante.sistEndretAv !== plante.lagtTilAv
      ? `sist endret av ${plante.sistEndretAv} ${datoKort(plante.endret)}`
      : null,
  ].filter(Boolean).join(" · ");

  return (
    <Kort className="overflow-hidden">
      <div className="flex items-start gap-3 p-3">
        <Miniatyr navn={plante.norskNavn} />
        <div className="min-w-0 flex-1">
          <div className="font-serif text-lg leading-tight" style={{ color: C.skog }}>{plante.norskNavn}</div>
          {plante.latinskNavn && (
            <div className="font-serif text-xs italic" style={{ color: C.bark }}>{plante.latinskNavn}</div>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: C.dempet }}>
            {plante.sted && (
              <span className="inline-flex items-center gap-1"><MapPin size={12} /> {plante.sted}</span>
            )}
            {plante.plantedato && (
              <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {plante.plantedato}</span>
            )}
          </div>
          {historikk && (
            <div className="mt-1 text-xs" style={{ color: C.dempet }}>{historikk}</div>
          )}
        </div>
        <button type="button" onClick={() => åpneRedigering(plante)} className="rounded-full p-2"
          style={{ color: C.mose }} title="Rediger">
          <Pencil size={16} />
        </button>
      </div>

      <button type="button" onClick={() => setÅpen(!åpen)}
        className="min-h-[44px] w-full border-t px-3 py-2 text-left text-xs font-medium uppercase tracking-widest"
        style={{ borderColor: C.kant, color: C.dempet }}>
        {åpen ? "Skjul skjøtsel" : "Vis skjøtsel"}
      </button>

      {åpen && (
        <div className="px-3 pb-3">
          {plante.notater && <Rad tittel="Notater" verdi={plante.notater} />}
          <Rad tittel="Herdighet" verdi={plante.herdighet} />
          <Rad tittel="Plassering" verdi={plante.plassering} />
          <Rad tittel="Jord" verdi={plante.jord} />
          <Rad tittel="Vanning" verdi={plante.vanning} />
          <Rad tittel="Gjødsling" verdi={plante["gjødsling"]} />
          <Rad tittel="Beskjæring"
            verdi={beskjæring ? [beskjæring["når"], beskjæring.hvordan].filter(Boolean).join(" — ") : ""} />
          <Rad tittel="Vinterdekking" verdi={plante.vinterdekking} />
          <Rad tittel="Sykdommer og skadedyr" verdi={plante.sykdommer} />

          <div className="flex flex-wrap items-center gap-x-4 border-t pt-2" style={{ borderColor: C.kant }}>
            <WikiLenke plante={plante} />
            {plantePunkter(plante).length > 0 && (
              <button type="button" onClick={() => setVisKart(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm underline"
                style={{ color: C.mose }}>
                <KartIkon size={13} /> Vis på hagekartet
              </button>
            )}
          </div>

          {visKart && plantePunkter(plante).length > 0 && (
            <KartModal
              tittel={plante.norskNavn}
              punkter={plantePunkter(plante)}
              farge={planteFarge(plante)}
              kanRedigere={false}
              lukk={() => setVisKart(false)}
            />
          )}

          {oppgaver.length > 0 && (
            <div className="border-t pt-2.5" style={{ borderColor: C.kant }}>
              <div className="text-xs font-medium uppercase tracking-widest" style={{ color: C.dempet }}>
                Oppgaver
              </div>
              <div className="mt-1.5 space-y-1.5">
                {oppgaver.map((o, i) => {
                  const t = typeFor(o);
                  return (
                    <div key={o.id || i} className="flex gap-2">
                      <t.Ikon size={13} className="mt-0.5 shrink-0" color={C.mose} />
                      <div className="min-w-0 text-sm" style={{ color: C.tekst }}>
                        {o.oppgave}
                        <span className="font-mono text-xs" style={{ color: C.bark }}> · {periodeTekst(o)}</span>
                        {o.notat && (
                          <div className="text-xs leading-relaxed" style={{ color: C.dempet }}>{o.notat}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </Kort>
  );
}

function Planter({ planter, laster, oppdater, slett, gåTilLeggTil }) {
  const [søk, setSøk] = useState("");
  const [redigerer, setRedigerer] = useState(null);

  const treff = useMemo(() => {
    const q = søk.trim().toLowerCase();
    if (!q) return planter;
    return planter.filter((p) =>
      [p.norskNavn, p.latinskNavn, p.sted, p.notater].filter(Boolean).join(" ").toLowerCase().includes(q)
    );
  }, [planter, søk]);

  if (laster) return <Kort><BlomsterLaster tekst="Henter hagen …" /></Kort>;

  if (planter.length === 0) {
    return (
      <Kort className="p-6 text-center">
        <Blomst size={36} className="mx-auto" />
        <h2 className="mt-3 font-serif text-xl" style={{ color: C.skog }}>Hagen er tom foreløpig</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed" style={{ color: C.dempet }}>
          Legg til den første planten, så bygger dere hagen sammen.
        </p>
        <div className="mt-4 flex justify-center">
          <Knapp onClick={gåTilLeggTil}><Plus size={16} /> Legg til en plante</Knapp>
        </div>
      </Kort>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-full border px-3 py-2.5"
        style={{ borderColor: C.kant, background: "#FFFFFF" }}>
        <Search size={15} color={C.dempet} />
        <input
          value={søk}
          onChange={(e) => setSøk(e.target.value)}
          placeholder="Søk i navn, sted eller notater"
          className="w-full bg-transparent text-base outline-none"
          style={{ color: C.tekst }}
        />
        {søk && (
          <button type="button" onClick={() => setSøk("")} style={{ color: C.dempet }} title="Tøm søket">
            <X size={15} />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between px-1">
        <span className="font-mono text-xs uppercase tracking-widest" style={{ color: C.dempet }}>
          {treff.length} av {planter.length} planter
        </span>
      </div>

      <div className="space-y-3">
        {treff.map((p) => (
          <PlanteKort key={p.id} plante={p} åpneRedigering={setRedigerer} />
        ))}
      </div>

      {treff.length === 0 && (
        <Kort className="p-5 text-center text-sm" style={{ color: C.dempet }}>
          Ingen planter passer søket. Prøv et kortere ord.
        </Kort>
      )}

      {redigerer && (
        <PlanteRedigering
          plante={redigerer}
          lukk={() => setRedigerer(null)}
          lagre={async (ny) => { await oppdater(ny); setRedigerer(null); }}
          slett={async (id) => { await slett(id); setRedigerer(null); }}
        />
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Fane 3: Kart – trykk på en nål og se planten
   ──────────────────────────────────────────────────────────── */
function KartFane({ planter, laster }) {
  const [valgt, setValgt] = useState(null);
  const plasserte = useMemo(() => planter.filter((p) => plantePunkter(p).length > 0), [planter]);
  const markører = useMemo(() => {
    const ut = [];
    plasserte.forEach((p) => {
      plantePunkter(p).forEach((pt, i) => {
        ut.push({ id: p.id + "::" + i, x: pt.x, y: pt.y, farge: planteFarge(p), uthevet: p.id === valgt });
      });
    });
    return ut;
  }, [plasserte, valgt]);
  const uplasserte = planter.length - plasserte.length;
  const plante = valgt ? planter.find((p) => p.id === valgt) : null;
  const oppgaver = plante && Array.isArray(plante.sesongoppgaver) ? plante.sesongoppgaver : [];

  if (laster) return <Kort><BlomsterLaster tekst="Henter kartet …" /></Kort>;

  if (plasserte.length === 0) {
    return (
      <Kort className="p-6 text-center">
        <KartIkon size={32} className="mx-auto" color={C.mose} />
        <h2 className="mt-3 font-serif text-xl" style={{ color: C.skog }}>Ingen planter på kartet ennå</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed" style={{ color: C.dempet }}>
          Åpne en plante i Planter-fanen og velg «Plasser på kartet», eller sett nålen
          allerede når dere legger til en ny plante.
        </p>
      </Kort>
    );
  }

  return (
    <div className="space-y-3">
      <Kort className="p-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-xl" style={{ color: C.skog }}>Hagekartet</h2>
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: C.dempet }}>
            {plasserte.length} plassert · {markører.length} punkter
          </span>
        </div>
        <p className="mt-1 text-sm" style={{ color: C.dempet }}>
          Trykk på en nål for å se planten. Zoom med to fingre eller knappene.
        </p>
        <div className="mt-2">
          <Hagekart
            markører={markører}
            vedVelgMarkør={(mid) => setValgt(mid ? String(mid).split("::")[0] : null)}
          />
        </div>
      </Kort>

      {plante ? (
        <Kort className="p-4">
          <div className="flex items-start gap-3">
            <Miniatyr navn={plante.norskNavn} />
            <div className="min-w-0 flex-1">
              <h3 className="font-serif text-lg leading-tight" style={{ color: C.skog }}>
                {plante.norskNavn}
              </h3>
              {plante.latinskNavn && (
                <div className="font-serif text-xs italic" style={{ color: C.bark }}>{plante.latinskNavn}</div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: C.dempet }}>
                {plante.sted && (
                  <span className="inline-flex items-center gap-1"><MapPin size={12} /> {plante.sted}</span>
                )}
                {plante.plantedato && (
                  <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {plante.plantedato}</span>
                )}
              </div>
            </div>
            <button type="button" onClick={() => setValgt(null)} className="rounded-full p-2"
              style={{ color: C.dempet }} title="Lukk">
              <X size={16} />
            </button>
          </div>
          <div className="mt-2">
            <Rad tittel="Herdighet" verdi={plante.herdighet} />
            {plante.notater && <Rad tittel="Notater" verdi={plante.notater} />}
            {oppgaver.length > 0 && (
              <div className="border-t py-2.5" style={{ borderColor: C.kant }}>
                <div className="text-xs font-medium uppercase tracking-widest" style={{ color: C.dempet }}>
                  Oppgaver
                </div>
                <div className="mt-1.5 space-y-1">
                  {oppgaver.map((o, i) => {
                    const t = typeFor(o);
                    return (
                      <div key={o.id || i} className="flex gap-2 text-sm" style={{ color: C.tekst }}>
                        <t.Ikon size={13} className="mt-0.5 shrink-0" color={C.mose} />
                        <span className="min-w-0">
                          {o.oppgave}
                          <span className="font-mono text-xs" style={{ color: C.bark }}> · {periodeTekst(o)}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="border-t pt-2" style={{ borderColor: C.kant }}>
              <WikiLenke plante={plante} />
            </div>
          </div>
        </Kort>
      ) : (
        <Kort className="p-4 text-sm" style={{ color: C.dempet }}>
          Ingen plante valgt — trykk på en nål på kartet.
        </Kort>
      )}

      {uplasserte > 0 && (
        <div className="px-1 text-xs" style={{ color: C.dempet }}>
          {uplasserte} {uplasserte === 1 ? "plante er" : "planter er"} ikke plassert på kartet ennå.
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Fane 3: Plan + eksport
   ──────────────────────────────────────────────────────────── */
function Eksportpanel({ planter, rader, lukk }) {
  const iÅr = new Date().getFullYear();
  const [alle, setAlle] = useState(true);
  const [valgte, setValgte] = useState(() => planter.map((p) => p.id));
  const [år, setÅr] = useState(iÅr);

  const utvalg = useMemo(
    () => (alle ? rader : rader.filter((r) => valgte.includes(r.plante.id))),
    [alle, valgte, rader]
  );
  const planterIUtvalg = useMemo(() => {
    const ids = {};
    utvalg.forEach((r) => { ids[r.plante.id] = true; });
    return planter.filter((p) => ids[p.id]);
  }, [utvalg, planter]);

  function filbase() {
    const énPlante = !alle && valgte.length === 1;
    const funnet = énPlante ? planter.find((p) => p.id === valgte[0]) : null;
    const navn = énPlante && funnet ? `hagen-min-${funnet.norskNavn}-${år}` : `hagen-min-skjotselsplan-${år}`;
    return navn.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  }

  function eksporterIcs() {
    if (utvalg.length === 0) return;
    lastNedTekst(lagIcs(utvalg, Number(år)), filbase() + ".ics");
    lukk();
  }

  function eksporterExcel() {
    if (utvalg.length === 0) return;
    lagExcel(utvalg, planterIUtvalg, filbase() + ".xlsx");
    lukk();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(35,41,34,0.45)" }}>
      <div className="max-h-full w-full overflow-y-auto rounded-t-3xl" style={{ background: C.kort }}>
        <div className="sticky top-0 flex items-center justify-between border-b px-4 py-3"
          style={{ background: C.kort, borderColor: C.kant }}>
          <h3 className="font-serif text-lg" style={{ color: C.skog }}>Eksporter planen</h3>
          <button type="button" onClick={lukk} className="rounded-full p-2" style={{ color: C.dempet }} title="Lukk">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-4 pb-8">
          <p className="text-sm leading-relaxed" style={{ color: C.dempet }}>
            Kalenderfilen (.ics) gir heldagsoppgaver som gjentas hvert år — importer i Google Kalender
            (Innstillinger → Importer) eller Apple Kalender (Fil → Importer). Excel-filen (.xlsx) gir planen,
            planteregisteret og en årsoversikt som tre ark.
          </p>

          <div>
            <Etikett>Omfang</Etikett>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setAlle(true)}
                className="min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                style={{ borderColor: alle ? C.mose : C.kant, background: alle ? "#EDF2EA" : "#fff", color: C.tekst }}>
                Hele planen
              </button>
              <button type="button" onClick={() => setAlle(false)}
                className="min-h-[44px] rounded-xl border px-3 py-2 text-sm"
                style={{ borderColor: !alle ? C.mose : C.kant, background: !alle ? "#EDF2EA" : "#fff", color: C.tekst }}>
                Velg planter
              </button>
            </div>
          </div>

          {!alle && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <Etikett>Planter</Etikett>
                <div className="flex gap-3 text-xs">
                  <button type="button" onClick={() => setValgte(planter.map((p) => p.id))} style={{ color: C.skog }}>
                    Velg alle
                  </button>
                  <button type="button" onClick={() => setValgte([])} style={{ color: C.dempet }}>
                    Fjern alle
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                {planter.map((p) => (
                  <Avkrysning
                    key={p.id}
                    merket={valgte.includes(p.id)}
                    sett={(på) => setValgte((v) => (på ? v.concat(v.includes(p.id) ? [] : [p.id]) : v.filter((x) => x !== p.id)))}
                  >
                    {p.norskNavn}
                    <span className="ml-1 font-mono text-xs" style={{ color: C.dempet }}>
                      ({(p.sesongoppgaver || []).length})
                    </span>
                  </Avkrysning>
                ))}
              </div>
            </div>
          )}

          <div>
            <Etikett>Startår</Etikett>
            <select value={år} onChange={(e) => setÅr(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-base outline-none"
              style={{ borderColor: C.kant, background: "#fff", color: C.tekst }}>
              <option value={iÅr}>{iÅr}</option>
              <option value={iÅr + 1}>{iÅr + 1}</option>
            </select>
          </div>

          <div className="space-y-2 border-t pt-3" style={{ borderColor: C.kant }}>
            <div className="font-mono text-xs uppercase tracking-widest" style={{ color: C.dempet }}>
              {utvalg.length} oppgaver · {planterIUtvalg.length} planter
            </div>
            <Knapp onClick={eksporterIcs} disabled={utvalg.length === 0} className="w-full">
              <Download size={16} /> Last ned kalender (.ics)
            </Knapp>
            <Knapp onClick={eksporterExcel} disabled={utvalg.length === 0} variant="sekundar" className="w-full">
              <FileSpreadsheet size={16} /> Last ned Excel (.xlsx)
            </Knapp>
          </div>
        </div>
      </div>
    </div>
  );
}

function Årsstripe({ perMåned, aktiv, velg }) {
  const maks = Math.max(1, ...perMåned.map((m) => m.length));
  const iDag = new Date().getMonth() + 1;
  return (
    <div className="grid grid-cols-12 gap-1">
      {perMåned.map((oppg, i) => {
        const m = i + 1;
        const høyde = Math.max(3, Math.round((oppg.length / maks) * 26));
        const valgt = aktiv === m;
        return (
          <button key={m} type="button" onClick={() => velg(valgt ? null : m)}
            className="flex flex-col items-center justify-end gap-1 rounded-lg pb-1 pt-1"
            style={{ background: valgt ? "#E3EDE1" : "transparent" }}
            title={`${MÅNEDER[i]}: ${oppg.length} oppgaver`}>
            {m === iDag
              ? <Blomst size={11} color={C.oker} senter={C.skog} />
              : <div style={{ height: 11 }} />}
            <div className="w-full rounded-sm"
              style={{ height: `${høyde}px`, background: oppg.length ? (valgt ? C.skog : C.mose) : C.kant }} />
            <span className="font-mono text-[10px] uppercase" style={{ color: C.dempet }}>
              {MÅNED_KORT[i].slice(0, 1)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Plan({ planter, laster, gåTilLeggTil }) {
  const [plantefilter, setPlantefilter] = useState("alle");
  const [typefilter, setTypefilter] = useState("alle");
  const [månedsfokus, setMånedsfokus] = useState(null);
  const [eksport, setEksport] = useState(false);

  const rader = useMemo(() => {
    const ut = [];
    planter.forEach((p) => {
      (p.sesongoppgaver || []).forEach((o) => ut.push({ plante: p, oppgave: o, type: typeFor(o) }));
    });
    return ut;
  }, [planter]);

  const filtrert = useMemo(() => rader.filter((r) =>
    (plantefilter === "alle" || r.plante.id === plantefilter) &&
    (typefilter === "alle" || r.type.id === typefilter)
  ), [rader, plantefilter, typefilter]);

  const perMåned = useMemo(
    () => Array.from({ length: 12 }, (_, i) => filtrert.filter((r) => iMåned(r.oppgave, i + 1))),
    [filtrert]
  );

  const brukteTyper = useMemo(() => {
    const sett = {};
    rader.forEach((r) => { sett[r.type.id] = true; });
    return TYPER.concat([ANNET]).filter((t) => sett[t.id]);
  }, [rader]);

  const iDag = new Date().getMonth() + 1;
  const synlige = månedsfokus ? [månedsfokus - 1] : perMåned.map((_, i) => i);

  if (laster) return <Kort><BlomsterLaster tekst="Setter opp hageåret …" /></Kort>;

  if (planter.length === 0) {
    return (
      <Kort className="p-6 text-center">
        <Blomst size={36} className="mx-auto" />
        <h2 className="mt-3 font-serif text-xl" style={{ color: C.skog }}>Ingen oppgaver ennå</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed" style={{ color: C.dempet }}>
          Planen fylles av plantene dere legger til. Start med én, så har dere et hageår.
        </p>
        <div className="mt-4 flex justify-center">
          <Knapp onClick={gåTilLeggTil}><Plus size={16} /> Legg til en plante</Knapp>
        </div>
      </Kort>
    );
  }

  return (
    <div className="space-y-4">
      <Kort className="p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl" style={{ color: C.skog }}>Hageåret</h2>
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: C.dempet }}>
            {filtrert.length} oppgaver
          </span>
        </div>

        <div className="mt-3">
          <Årsstripe perMåned={perMåned} aktiv={månedsfokus} velg={setMånedsfokus} />
        </div>

        <div className="mt-4 space-y-2">
          <label className="block">
            <Etikett>Plante</Etikett>
            <select value={plantefilter} onChange={(e) => setPlantefilter(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-base outline-none"
              style={{ borderColor: C.kant, background: "#fff", color: C.tekst }}>
              <option value="alle">Alle planter</option>
              {planter.map((p) => <option key={p.id} value={p.id}>{p.norskNavn}</option>)}
            </select>
          </label>
          <label className="block">
            <Etikett>Oppgavetype</Etikett>
            <select value={typefilter} onChange={(e) => setTypefilter(e.target.value)}
              className="w-full rounded-xl border px-3 py-2.5 text-base outline-none"
              style={{ borderColor: C.kant, background: "#fff", color: C.tekst }}>
              <option value="alle">Alle typer</option>
              {brukteTyper.map((t) => <option key={t.id} value={t.id}>{t.navn}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          <Knapp onClick={() => setEksport(true)} disabled={filtrert.length === 0} className="w-full">
            <Download size={16} /> Eksporter planen
          </Knapp>
          {(plantefilter !== "alle" || typefilter !== "alle" || månedsfokus) && (
            <Knapp variant="sekundar" className="w-full"
              onClick={() => { setPlantefilter("alle"); setTypefilter("alle"); setMånedsfokus(null); }}>
              Nullstill filtre
            </Knapp>
          )}
        </div>
      </Kort>

      <div className="space-y-3">
        {synlige.map((i) => {
          const m = i + 1;
          const oppg = perMåned[i];
          const nå = m === iDag;

          const grupper = [];
          const idx = {};
          oppg.forEach((r) => {
            let g = idx[r.type.id];
            if (!g) { g = { type: r.type, navn: [] }; idx[r.type.id] = g; grupper.push(g); }
            if (!g.navn.includes(r.plante.norskNavn)) g.navn.push(r.plante.norskNavn);
          });

          return (
            <Kort key={m} className="p-3" style={nå ? { borderColor: C.oker, background: "#FCFBF3" } : {}}>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-xs" style={{ color: nå ? C.oker : C.bark }}>{pad(m)}</span>
                <h3 className="font-serif text-lg capitalize" style={{ color: C.skog }}>{MÅNEDER[i]}</h3>
                {oppg.length > 0 && (
                  <span className="ml-auto font-mono text-xs" style={{ color: C.dempet }}>{oppg.length}</span>
                )}
              </div>

              {grupper.length === 0 ? (
                <div className="py-1.5 text-sm" style={{ color: C.dempet }}>Ingen oppgaver.</div>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {grupper.map((g) => (
                    <div key={g.type.id} className="flex gap-2.5">
                      <g.type.Ikon size={14} className="mt-0.5 shrink-0" color={C.mose} />
                      <div className="min-w-0 text-sm leading-relaxed" style={{ color: C.tekst }}>
                        <span className="font-medium">{g.type.navn}:</span>{" "}
                        <span style={{ color: C.dempet }}>{g.navn.join(", ")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Kort>
          );
        })}
      </div>

      {eksport && <Eksportpanel planter={planter} rader={filtrert} lukk={() => setEksport(false)} />}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Rot – delt hage, lagreknapp, hjerter og bunnfaner
   ──────────────────────────────────────────────────────────── */
export default function HagenMin() {
  const [fane, setFane] = useState("planter");
  const [tilstand, setTilstand] = useState({ planter: [], slettet: [], sistLagret: null });
  const tilstandRef = useRef(tilstand);
  tilstandRef.current = tilstand;

  const [ulagret, setUlagret] = useState(false);
  const ulagretRef = useRef(ulagret);
  ulagretRef.current = ulagret;
  const [lagrer, setLagrer] = useState(false);

  const [meg, setMeg] = useState(null);
  const megRef = useRef(meg);
  megRef.current = meg;
  const [hjerter, setHjerter] = useState([]);
  const [visVelger, setVisVelger] = useState(false);
  const [laster, setLaster] = useState(true);
  const [synker, setSynker] = useState(false);
  const [harLagring, setHarLagring] = useState(true);
  const [melding, setMelding] = useState("");
  const [hjerteKvittering, setHjerteKvittering] = useState("");
  const [fullt, setFullt] = useState(false);
  const sistHentet = useRef(0);
  const kvitteringTimer = useRef(null);

  const megNavn = meg && meg.navn ? meg.navn : "";
  const andre = megNavn ? andreEnn(megNavn) : "";

  const hentAlt = useCallback(async (tving) => {
    if (typeof window === "undefined" || !window.storage) {
      setHarLagring(false);
      setLaster(false);
      return;
    }
    if (!tving && Date.now() - sistHentet.current < 4000) return;
    sistHentet.current = Date.now();
    setSynker(true);
    const [råPlanter, råHjerter, råMeg] = await Promise.all([
      lesRå(NØKKEL, true),
      lesRå(HJERTENØKKEL, true),
      lesRå(MEGNØKKEL, false),
    ]);
    const flettet = flett(tilstandRef.current, normaliser(råPlanter));
    setTilstand(flettet);
    setFullt(byteStørrelse(flettet) > 4_000_000);
    if (Array.isArray(råHjerter)) setHjerter(råHjerter);
    if (råMeg && råMeg.navn && NAVN.includes(råMeg.navn)) {
      setMeg(råMeg);
    } else if (!megRef.current) {
      setVisVelger(true);
    }
    setSynker(false);
    setLaster(false);
  }, []);

  /* Lagreknappen: les ferskt, flett, stemple og skriv */
  const lagreNå = useCallback(async (stille) => {
    if (typeof window === "undefined" || !window.storage) return;
    setLagrer(true);
    const rå = await lesRå(NØKKEL, true);
    const basis = flett(tilstandRef.current, normaliser(rå));
    const ny = {
      ...basis,
      sistLagret: { tidspunkt: new Date().toISOString(), av: megRef.current && megRef.current.navn || "" },
    };
    setTilstand(ny);
    setFullt(byteStørrelse(ny) > 4_000_000);
    const ok = await skrivRå(NØKKEL, ny, true);
    if (ok) {
      setUlagret(false);
      setMelding("");
    } else if (!stille) {
      setMelding("Fikk ikke lagret. Prøv en gang til.");
    }
    setLagrer(false);
  }, []);

  useEffect(() => {
    hentAlt(true);
    const vedSynlig = () => {
      if (document.visibilityState === "visible") hentAlt(false);
      else if (ulagretRef.current) lagreNå(true); // sikkerhetslagring når appen legges bort
    };
    const vedFokus = () => hentAlt(false);
    document.addEventListener("visibilitychange", vedSynlig);
    window.addEventListener("focus", vedFokus);
    const intervall = setInterval(() => {
      if (ulagretRef.current) lagreNå(true); // sikkerhetslagring hvert 2,5 minutt
    }, AUTOLAGRING_MS);
    return () => {
      document.removeEventListener("visibilitychange", vedSynlig);
      window.removeEventListener("focus", vedFokus);
      clearInterval(intervall);
    };
  }, [hentAlt, lagreNå]);

  const byttFane = useCallback((f) => {
    setFane(f);
    hentAlt(false);
  }, [hentAlt]);

  /* Endringer holdes lokalt til Lagre trykkes (eller sikkerhetslagringen slår inn) */
  const endreLokalt = useCallback((muter) => {
    const ny = muter(tilstandRef.current);
    setTilstand(ny);
    setUlagret(true);
    setFullt(byteStørrelse(ny) > 4_000_000);
  }, []);

  const leggTil = useCallback(async (plante) => {
    const nå = new Date().toISOString();
    endreLokalt((b) => ({
      ...b,
      planter: b.planter.concat([{
        ...plante,
        opprettet: nå,
        endret: nå,
        lagtTilAv: megNavn,
        sistEndretAv: megNavn,
      }]),
    }));
  }, [endreLokalt, megNavn]);

  const oppdater = useCallback(async (plante) => {
    const nå = new Date().toISOString();
    endreLokalt((b) => ({
      ...b,
      planter: b.planter.map((p) =>
        p.id === plante.id ? { ...plante, endret: nå, sistEndretAv: megNavn } : p
      ),
    }));
  }, [endreLokalt, megNavn]);

  const slett = useCallback(async (id) => {
    const nå = new Date().toISOString();
    endreLokalt((b) => ({
      ...b,
      planter: b.planter.filter((p) => p.id !== id),
      slettet: b.slettet.concat([{ id, tidspunkt: nå }]),
    }));
  }, [endreLokalt]);

  /* Hjerter – lagres umiddelbart på egen nøkkel */
  const sendHjerte = useCallback(async () => {
    if (!megNavn) { setVisVelger(true); return; }
    const nå = new Date().toISOString();
    const fersk = await lesRå(HJERTENØKKEL, true);
    const kart = {};
    (Array.isArray(fersk) ? fersk : []).concat(hjerter).forEach((h) => {
      if (h && h.id) kart[h.id] = h;
    });
    const nyId = "h-" + uid();
    kart[nyId] = { id: nyId, fra: megNavn, tidspunkt: nå };
    const liste = Object.keys(kart).map((k) => kart[k])
      .sort((a, b) => String(a.tidspunkt).localeCompare(String(b.tidspunkt)))
      .slice(-100);
    setHjerter(liste);
    await skrivRå(HJERTENØKKEL, liste, true);
    setHjerteKvittering(`Hjerte sendt til ${andre}`);
    if (kvitteringTimer.current) clearTimeout(kvitteringTimer.current);
    kvitteringTimer.current = setTimeout(() => setHjerteKvittering(""), 3500);
  }, [megNavn, andre, hjerter]);

  const nyttHjerte = useMemo(() => {
    if (!meg) return null;
    const sett = meg.sisteSettHjerte || "";
    const tilMeg = hjerter.filter((h) => h && h.fra && h.fra !== meg.navn && String(h.tidspunkt || "") > sett);
    return tilMeg.length ? tilMeg[tilMeg.length - 1] : null;
  }, [hjerter, meg]);

  const kvitterHjerte = useCallback(async () => {
    if (!meg || !nyttHjerte) return;
    const ny = { ...meg, sisteSettHjerte: nyttHjerte.tidspunkt };
    setMeg(ny);
    await skrivRå(MEGNØKKEL, ny, false);
  }, [meg, nyttHjerte]);

  const hjerterDenneMåneden = useMemo(() => {
    const nå = new Date();
    const prefiks = `${nå.getFullYear()}-${pad(nå.getMonth() + 1)}`;
    return hjerter.filter((h) => String((h && h.tidspunkt) || "").startsWith(prefiks)).length;
  }, [hjerter]);

  const velgNavn = useCallback(async (navn) => {
    const ny = { navn, sisteSettHjerte: (megRef.current && megRef.current.sisteSettHjerte) || "" };
    setMeg(ny);
    setVisVelger(false);
    await skrivRå(MEGNØKKEL, ny, false);
  }, []);

  const sistLagret = tilstand.sistLagret;
  const lagreStatus = ulagret
    ? "Ulagrede endringer"
    : sistLagret && sistLagret.tidspunkt
      ? `Sist lagret ${klokkeTid(sistLagret.tidspunkt)}${sistLagret.av ? ` av ${sistLagret.av}` : ""}`
      : "Ikke lagret ennå";

  const faner = [
    { id: "leggtil", navn: "Legg til", Ikon: Plus },
    { id: "planter", navn: "Planter", Ikon: Leaf },
    { id: "kart", navn: "Kart", Ikon: KartIkon },
    { id: "plan", navn: "Plan", Ikon: CalendarDays },
  ];

  return (
    <div className="min-h-screen w-full" style={{ background: C.papir, color: C.tekst }}>
      <style>{`
        @keyframes blomstre { 0%, 100% { transform: scale(.6); opacity: .7; } 50% { transform: scale(1); opacity: 1; } }
        .blomstre { animation: blomstre 2.4s ease-in-out infinite; transform-origin: center; display: inline-flex; }
        @media (prefers-reduced-motion: reduce) {
          .blomstre { animation: none; }
          * { transition: none !important; }
        }
      `}</style>

      <div className="mx-auto max-w-md px-3 pb-44 pt-4">
        <header className="relative mb-4 overflow-hidden">
          <Blomst size={110} className="pointer-events-none absolute -right-5 -top-7"
            style={{ opacity: 0.07 }} />
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="font-serif text-3xl leading-none tracking-tight" style={{ color: C.skog }}>
                Hagen min 1.2
              </h1>
              <p className="mt-1.5 text-sm" style={{ color: C.dempet }}>
                Jakob og Kirstens hage
              </p>
            </div>
            <div className="flex items-center gap-1.5 pt-0.5">
              <button type="button" onClick={() => hentAlt(true)}
                className="rounded-full border p-2.5"
                style={{ borderColor: C.kant, background: C.kort, color: C.mose }}
                title="Hent oppdateringer">
                <RefreshCw size={16} className={synker ? "animate-spin" : ""} />
              </button>
              <button type="button" onClick={sendHjerte}
                className="flex items-center gap-1.5 rounded-full border py-2.5 pl-3 pr-3.5"
                style={{ borderColor: "#E7D2D6", background: C.roseLys, color: C.rose }}
                title={megNavn ? `Send hjerte til ${andre}` : "Send hjerte"}>
                <Heart size={16} fill={C.rose} />
                {hjerterDenneMåneden > 0 && (
                  <span className="font-mono text-xs">{hjerterDenneMåneden}</span>
                )}
              </button>
            </div>
          </div>
          {megNavn && (
            <button type="button" onClick={() => setVisVelger(true)}
              className="mt-2 rounded-full border px-3 py-1 text-xs"
              style={{ borderColor: C.kant, background: C.kort, color: C.dempet }}>
              Du er {megNavn} — trykk for å bytte
            </button>
          )}
        </header>

        {hjerteKvittering && (
          <div className="mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-sm"
            style={{ background: C.roseLys, color: C.rose }}>
            <Heart size={14} fill={C.rose} /> {hjerteKvittering}
          </div>
        )}

        {nyttHjerte && !hjerteKvittering && (
          <Kort className="mb-3 p-3" style={{ borderColor: "#E7D2D6", background: "#FDF8F9" }}>
            <div className="flex items-center gap-2.5">
              <Heart size={18} fill={C.rose} color={C.rose} className="shrink-0" />
              <div className="min-w-0 flex-1 text-sm" style={{ color: C.tekst }}>
                {nyttHjerte.fra} sendte deg et hjerte {relativTid(nyttHjerte.tidspunkt)}
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <Knapp variant="rose" onClick={async () => { await sendHjerte(); await kvitterHjerte(); }}
                className="flex-1">
                <Heart size={14} fill="#FDF7F8" /> Send tilbake
              </Knapp>
              <button type="button" onClick={kvitterHjerte} className="rounded-full p-2.5"
                style={{ color: C.dempet }} title="Lukk">
                <X size={16} />
              </button>
            </div>
          </Kort>
        )}

        {!harLagring && (
          <div className="mb-3 rounded-xl px-3 py-2 text-xs" style={{ background: "#F5EBD4", color: "#7A5C1E" }}>
            Lagring er ikke tilgjengelig her, så hagen forsvinner når appen lukkes.
          </div>
        )}
        {fullt && (
          <div className="mb-3 rounded-xl px-3 py-2 text-xs" style={{ background: "#F5EBD4", color: "#7A5C1E" }}>
            Hagen nærmer seg lagringsgrensen. Slett noen planter eller korte ned notater for å frigjøre plass.
          </div>
        )}
        {melding && (
          <div className="mb-3 rounded-xl px-3 py-2 text-xs" style={{ background: "#F5E4DD", color: C.varsel }}>
            {melding}
          </div>
        )}

        {fane === "leggtil" && (
          <LeggTil leggTil={leggTil} gåTilPlanter={() => byttFane("planter")} />
        )}
        {fane === "planter" && (
          <Planter planter={tilstand.planter} laster={laster} oppdater={oppdater} slett={slett}
            gåTilLeggTil={() => byttFane("leggtil")} />
        )}
        {fane === "kart" && (
          <KartFane planter={tilstand.planter} laster={laster} />
        )}
        {fane === "plan" && (
          <Plan planter={tilstand.planter} laster={laster} gåTilLeggTil={() => byttFane("leggtil")} />
        )}

        <footer className="mt-8 text-center text-xs leading-relaxed" style={{ color: C.dempet }}>
          Rådene er et utgangspunkt — vurder dem mot deres eget mikroklima og herdighetssone.
        </footer>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40"
        style={{ background: C.kort, paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto max-w-md border-t px-3 py-2" style={{ borderColor: C.kant }}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5 text-xs"
              style={{ color: ulagret ? C.oker : C.dempet }}>
              {ulagret && (
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: C.oker }} />
              )}
              <span className="truncate">{lagreStatus}</span>
            </div>
            <Knapp onClick={() => lagreNå(false)} disabled={!ulagret || lagrer || !harLagring}
              className="shrink-0 !min-h-[38px] !px-4 !py-1.5">
              <Save size={15} /> {lagrer ? "Lagrer …" : "Lagre"}
            </Knapp>
          </div>
        </div>
        <nav className="mx-auto flex max-w-md border-t" style={{ borderColor: C.kant }}>
          {faner.map((f) => {
            const aktiv = fane === f.id;
            return (
              <button key={f.id} type="button" onClick={() => byttFane(f.id)}
                className="flex h-16 flex-1 flex-col items-center justify-center gap-1"
                style={{ color: aktiv ? C.skog : C.dempet }}>
                <f.Ikon size={20} strokeWidth={aktiv ? 2.4 : 1.8} />
                <span className="text-[11px] font-medium">{f.navn}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {visVelger && (
        <NavneVelger velg={velgNavn} kanLukkes={!!megNavn} lukk={() => setVisVelger(false)} />
      )}
    </div>
  );
}
