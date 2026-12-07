# Plan

Hvert steg ender med en publisert app som virker. Kryss av når «Ferdig når» er oppfylt.

## Steg 0 – Dokumentasjon
- [x] SPEC.md, BESLUTNINGER.md, PLAN.md, CLAUDE.md og referansen fra 1.2

**Ferdig når:** dokumentene ligger på main.

## Steg 1 – Skjelett
- [x] Vite, React, TypeScript og Tailwind med paletten som tema
- [x] Vitest med en første test
- [x] GitHub Actions som tester og bygger ved hver push og pull request
- [x] Publisering til GitHub Pages med eget domene (hage.byte2d.no)
- [x] Bunnfaner med fire tomme faner og blomstmotivet

**Ferdig når:** appen åpnes på telefonen via domenet, og Actions er grønn.

## Steg 2 – Supabase
- [x] Prosjekt opprettet, miljøvariabler satt (bare URL og publiserbar nøkkel i klienten)
- [x] Migreringer for de seks tabellene, med RLS og tester (`supabase/tests/`)
- [x] Privat lagringsbøtte for kartbilder
- [x] Anonym innlogging med invitasjonskode og visningsnavn
- [x] Start ny hage (med adressesøk), bli med via kode, husstand-siden

**Ferdig når:** to personer er logget inn i samme husstand fra hver sin telefon.

## Steg 3 – Planter og plan
- [x] `src/lib`: måneder, dato, oppgavetyper og bibliotekoppslag, med tester (løftet fra referansen)
- [x] `src/data/bibliotek.json` med de 45 plantene
- [x] Legg til (bibliotek og manuelt skjema)
- [x] Planter-fanen (søk, kort, rediger, slett, Wikipedia-lenke)
- [x] Plan-fanen (årsstripe, filtre, månedskort)
- [x] Automatisk lagring med status
- [ ] Testet på to telefoner (venter på at Supabase-prosjektet startes igjen)

**Ferdig når:** en plante lagt inn av den ene vises hos den andre, og testene er grønne.

## Steg 4 – Kart
- [x] OpenLayers med lagliste i `src/kart/lag.ts`: topografisk kart, terreng (lidar) og eiendomsgrenser
- [x] Kartet åpner over husstandens adresse
- [x] Punkter i plantens farge, infokort og plasseringsmodus
- [x] «Plasser på kartet» etter Legg til, og «Vis på kartet» på plantekortet
- [x] Kreditering «© Kartverket»
- [x] Posisjon: «Min posisjon» på kartet og «Der jeg står» i plasseringsmodus
- [ ] Terreng og eiendomsgrenser sjekket på telefon (geonorge.no er sperret i utviklingsmiljøet)
- [ ] Testet på to telefoner (venter på at Supabase-prosjektet startes igjen)

**Ferdig når:** punkter satt av den ene står på samme sted hos den andre.

## Steg 5 – Eget bilde → versjon 2.0
- [ ] Opplasting med nedskalering
- [ ] Legg på plass (flytt, skaler, gjennomsiktighet) med eiendomsgrensene som hjelp
- [ ] Kildetekst, bytt og fjern bilde
- [ ] Veiledning for skjermbilde fra norgeibilder.no

**Ferdig når:** et skjermbilde fra norgeibilder.no ligger riktig over eiendomsgrensene. Tagges **v2.0**, og appen tas i bruk.

## Steg 6 – Versjon 2.1
- [ ] Eksport til kalender og Excel (logikk fra referansen, med tester)
- [ ] Hjerter

**Ferdig når:** kalenderfila importeres i Google Kalender og Apple Kalender. Tagges **v2.1**.

## Steg 7 – Versjon 2.2: Google Play
- [ ] PWA: manifest, ikon, service worker
- [ ] Sletting av konto, personvernerklæring, datasikkerhetsskjema
- [ ] Android-pakke med Bubblewrap og `/.well-known/assetlinks.json`
- [ ] Intern test på Play, deretter produksjon

**Ferdig når:** appen kan lastes ned fra Google Play. Tagges **v2.2**.

## Steg 8 – Utvidelser, én om gangen
Rekkefølgen bestemmes underveis:
- Rotasjon av eget bilde, flere bilder
- Bed og hekker som flater og linjer
- Avkryssing av utførte oppgaver, påminnelser
- AI-oppslag
- Lag for lokal høyde, sanntidsoppdatering, bruk uten nett
