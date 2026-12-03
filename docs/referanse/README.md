# Referanse: Hagen min 1.2

`hagen-min-1.2.jsx` er den siste versjonen av appen slik den ble laget som Claude-artifact. Den er **fasit for oppførsel**, ikke kode som skal bygges videre på. Fila importeres aldri og ligger utenfor byggeprosessen.

Flyfotoet som var bakt inn i fila, er fjernet. I 2.0 laster hver husstand opp sitt eget bilde.

## Løftes over nesten uendret (ren logikk, allerede testet)

| I 1.2 | Hva det er | Havner i 2.0 |
| --- | --- | --- |
| `BIBLIOTEK` | 45 norske hageplanter med minimum skjøtsel | `src/data/bibliotek.json` |
| `normNavn`, `finnIBibliotek`, `fraBibliotek` | Oppslag i biblioteket med alias og poeng (terskel 50) | `src/lib/bibliotek.ts` |
| `TYPER`, `ANNET`, `typeFor` | Oppgavetype utledet av oppgaveteksten | `src/lib/oppgavetyper.ts` |
| `MÅNEDER`, `normMnd`, `vindu`, `iMåned`, `månedsliste`, `periodeTekst` | Månedshjelpere, også vinduer over årsskiftet | `src/lib/maneder.ts` |
| `datoKort`, `klokkeTid`, `relativTid` | Datovisning på bokmål | `src/lib/dato.ts` |
| `esc`, `brett`, `lagIcs` | Kalendereksport, oktett-bretting av linjer (æøå) | `src/lib/ics.ts` (versjon 2.1) |
| `lagExcel` | Excel med tre ark | `src/lib/excel.ts` (versjon 2.1) |
| `PUNKTFARGER`, `STANDARDFARGE` | Fargene på kartpunktene | `src/kart/farger.ts` |
| `C` | Fargepaletten | Tailwind-tema |
| `Blomst` | Blomstmotivet (SVG) | `src/komponenter/Blomst.tsx` |

## Skrives nytt

- Lagring: `window.storage`, `flett`, gravsteiner og Lagre-knappen erstattes av Supabase med automatisk lagring.
- Identitet: «Jeg er Jakob/Kirsten» erstattes av innlogging og husstand.
- Kart: det egne SVG-kartet erstattes av OpenLayers med ekte koordinater.
- AI-oppslaget (`lagSkjøtselAI`) er utenfor 2.0.
