# Beslutninger

Hver beslutning har én linje begrunnelse. Endres en beslutning, skrives den nye under med dato, og den gamle merkes som erstattet.

## Tatt 3. desember 2026

1. **Bygges på nytt.** 1.2 er fasit for oppførsel, ikke kodebase. Data fra 1.2 tas ikke med. *Ren start gir enklere kode og ingen migrering.*
2. **Web-app (PWA) som pakkes for Google Play** med Trusted Web Activity (Bubblewrap). *Én kodebase, og nye versjoner når brukerne uten ny godkjenning hos Google.*
3. **Google Play via bedriftskonto.** *Ingen krav om lukket test med 12 testere.*
4. **React, Vite, TypeScript og Tailwind.** *Kjent oppsett, og typer fanger feil i datamodellen tidlig.*
5. **GitHub Pages med eget domene.** *Gratis, og Play krever `/.well-known/assetlinks.json` i roten av domenet.*
6. **Supabase i eget prosjekt** (innlogging, Postgres, fillagring). *Appen blir offentlig og skal ikke dele database med andre apper.*
7. ~~Innlogging med engangskode på e-post~~ – *erstattet av 20.*
8. **Husstander i datamodellen fra start.** *Andre familier kan bruke appen uten ombygging.*
9. **Automatisk lagring, siste lagring vinner per rad.** *Databasen håndterer samtidighet, så flettelogikken og Lagre-knappen fra 1.2 trengs ikke.*
10. **OpenLayers.** Kartet vises i Web Mercator (EPSG:3857), koordinater lagres i WGS84. *Håndterer WMS og knip-zoom uten tillegg. UTM kan legges til hvis et lag krever det.*
11. **Kartverkets åpne lag** (CC BY 4.0) med «© Kartverket» alltid synlig. *Gratis og lovlig for alle brukere.*
12. **Ingen lisensiert flyfoto, og ingen forespørsel om tillatelse.** Flyfoto kun som brukerens eget bilde. *Ortofoto fra Norge i bilder er lisensbelagt. Skjermbilder kan brukes med kreditering.*
13. **Eget bilde lagres som et nordvendt rektangel** (min/maks lengde og bredde). Rotasjon kommer senere. *Skjermbilder fra norgeibilder.no peker mot nord.*
14. **Plantebiblioteket som JSON-fil i koden.** *Enkelt å endre og versjonere. Kan flyttes til databasen senere.*
15. **Norske navn uten æøå i kode og database.** Bokmål med æøå i alt brukeren ser. *Unngår problemer med spesialtegn i SQL og kode.*
16. **Ingen AI-oppslag i 2.0.** Feltet `kilde` er forberedt. *AI koster per oppslag, og biblioteket og det manuelle skjemaet dekker behovet.*
17. **Repoet er offentlig.** Ingen hemmeligheter, personopplysninger eller bilder av eiendommer i repoet. *Supabase-nøkkelen i klienten er offentlig by design. Tilgangen styres av RLS.*
18. **Én branch og pull request per endring.** main skal alltid virke. Versjoner tagges v2.0, v2.1 og så videre.
19. **Appen ligger på hage.byte2d.no.** byte2d.no samler flere verktøy, hvert på sitt underdomene. *Ett domene holder for alt, og Google Play-koblingen fungerer per underdomene.*
20. **Anonym innlogging, og invitasjonskoden er nøkkelen** (erstatter 7). Ingen e-post, ingen konto. Tilgangen ligger i nettleseren på telefonen; ved ny telefon kommer man inn igjen med koden. Sperre mot gjetting: 10 feil forsøk per time. *Supabase sin innebygde e-post når bare prosjektets eier, og egen e-posttjeneste ble valgt bort.*
21. **Offentlige Supabase-verdier i `.env` i repoet** (URL og publiserbar nøkkel). Lokale overstyringer i `.env.local`, som ikke sjekkes inn. *Verdiene er offentlige by design og havner uansett i appen; tilgangen styres av RLS.*
22. **Hjelpefunksjoner for tilgang i skjemaet `privat`**, utenfor API-et. Bare funksjoner appen skal kalle, ligger i `public`. *Supabase eksponerer alt i `public` som RPC.*
23. **Id-er for planter og oppgaver lages i appen**, og hvert lagringssteg tåler å kjøres på nytt (insert, upsert, «fjern de som ikke er med»). *En lagring som stopper halvveis, kan prøves igjen uten duplikater, uten egne databasefunksjoner.*
24. **Ett felles skjema for å legge inn og redigere planter**, med skjøtselsrådene i en sammenfoldet del. *Samme felter og regler begge steder, og skjemaet holdes kort på mobil.*

## Tatt 7. desember 2026

25. **Kartverkets tjenester, alle i EPSG:3857, uten nøkkel:**
    - Topografisk: WMTS-cachen `https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png`, nivå 0–18 (forstørres nærmere enn 18).
    - Terreng: WMS `https://wms.geonorge.no/skwms1/wms.hoyde-dtm`, laget `DTM:skyggerelieff`.
    - Eiendomsgrenser: WMS `https://wms.geonorge.no/skwms1/wms.matrikkelkart`, laget `matrikkelkart` (teiger, grenser, grensepunkter og matrikkelnummer), fra zoomnivå 15.

    *WMTS-cachen er rask og har «Ingen» tilgangsbegrensninger og avgifter i Capabilities. WMS gir lidar og eiendomsgrenser. Matrikkelkartet oppgir EPSG:3857; støtter et lag det likevel ikke, kan OpenLayers be om UTM og projisere selv (`ol/proj/utm`).*
26. **Posisjonen brukes bare i appen og lagres aldri**, bortsett fra som punkter brukeren selv lagrer. *Ingen personopplysning om hvor folk er, havner i databasen.*
27. **OpenLayers lastes først når kartet åpnes** (egen del av appen). *Resten av appen starter like raskt som før.*

## Åpne punkter

| Spørsmål | Avklares i |
| --- | --- |
| Terreng- og eiendomslagene (WMS) er ikke prøvd fra utviklingsmiljøet, der geonorge.no er sperret. Sjekkes på telefon. | Steg 4 |
| Gratisprosjekter i Supabase settes på pause ved lang inaktivitet. Uproblematisk ved daglig bruk, vurderes før Play-lansering. | Steg 7 |
