# Hagen min 2.0 – funksjonsbeskrivelse

Dette dokumentet beskriver hva versjon 2.0 skal gjøre. Det er bygget på 1.2 (se `docs/referanse/`) og beslutningene i `docs/BESLUTNINGER.md`. Endres omfanget, oppdateres dette dokumentet først.

## 1. Formål

Et planteregister med skjøtselsplan og hagekart for en husstand. Flere i samme husstand ser og endrer den samme hagen fra hver sin telefon. Appen skal være enkel, gratis å drive og fungere for hvilken som helst hage i Norge.

## 2. Prinsipper

- **Enkelt først.** Det minste som er nyttig, så utvidelser én om gangen.
- **Mobil først.** Én kolonne, bunnfaner, store trykkflater. På PC skal den virke, ikke være optimalisert.
- **Gratis drift.** Kun gratisnivåer og åpne data.
- **Åpne kartdata.** Kartverkets åpne lag. Flyfoto bare som bilde brukeren selv legger inn.
- **Bokmål** i alt brukeren ser.

## 3. Innlogging og husstand

- **Ingen konto, ingen e-post.** Første gang appen brukes, velger man «Bli med i en hage» eller «Start en ny hage». Da opprettes en anonym innlogging som lagres i nettleseren på telefonen.
- **Start en ny hage:** hagenavn, adresse og eget navn. Adressen søkes opp i Kartverkets adresse-API og gir husstandens koordinat.
- **Bli med:** invitasjonskoden (6 tegn) fra et medlem og eget navn. Feil kode gir «Fant ingen hage med den koden». Etter 10 feil forsøk på en time sperres brukeren i en time.
- **Invitasjonskoden er nøkkelen.** Den deles med dem som skal være med, og brukes for å komme inn igjen fra en ny telefon. «Lag ny kode» gjør at den gamle slutter å virke for nye.
- Alle medlemmer har like rettigheter. En bruker tilhører én husstand i 2.0. Datamodellen tillater flere senere.
- **Husstand-siden** (knappen «Husstand» i toppen): adresse, invitasjonskode med «Lag ny kode», medlemmer med «Fjern» for andre enn seg selv (f.eks. en gammel telefon), og bytt eget navn.

## 4. Navigasjon

- Fire bunnfaner: **Legg til · Planter · Kart · Plan**. Appen åpner på Planter.
- Topp: «Hagen min», lagringsstatus og menyknapp til husstand-siden.

## 5. Lagring

- Alt lagres med en gang: når en plante legges i hagen, når «Lagre endringer» trykkes i redigeringen, og når en plante slettes. Ingen felles Lagre-knapp.
- Lagringsstatus i toppen: «Lagrer …», «Sist lagret i dag 14:32 av Kirsten» (siste endring i hagen) eller «Fikk ikke lagret».
- Feiler en lagring, blir skjemaet stående åpent med det brukeren skrev, og brukeren prøver igjen. Id-ene lages i appen, så et nytt forsøk lager aldri duplikater.
- Data hentes på nytt når appen åpnes, ved fanebytte og når appen kommer i fokus.
- Siste lagring vinner per rad. Ingen sanntidsoppdatering i 2.0.
- Krever nett. Uten nett vises en melding, og ingenting går tapt av det som allerede er lagret.

## 6. Legg til plante

1. Brukeren skriver **navn** (fritekst) og eventuelt **sted i hagen** (fritekst, f.eks. «vestvegg»).
2. **«Finn skjøtselsplan»** slår opp i plantebiblioteket med navn og alias (poeng, terskel 50).
   - **Treff:** planen vises med merket «Fra plantebiblioteket». Brukerens navn beholdes som visningsnavn, slik at sortsnavn bevares («Klatrerose New Dawn»).
   - **Ingen treff:** manuelt skjema åpnes med beskjeden «Planten finnes ikke i biblioteket. Legg den inn selv.»
3. Lenken **«…eller legg inn planten selv»** er alltid tilgjengelig.
4. Før lagring kan brukeren fylle inn plantedato og notater.
5. Etter lagring: «Se hagen», «Plasser på kartet» og «Legg til en til».

**Manuelt skjema:** navn, latinsk navn, sted, plantedato, notater og en oppgavebygger. Hver oppgave har tekst, måned fra, måned til, gjentas (årlig, månedlig, ukentlig) og notat.

## 7. Planter-fanen

- **Søk** i navn, latinsk navn, sted og notater. Telleren viser «3 av 12 planter».
- **Plantekort:** medaljong (blomstmotiv i plantens kartfarge), navn, latinsk navn, sted, plantedato og «Lagt til av X · sist endret av Y 3. des».
- **«Vis skjøtsel»** utvider kortet med notater, herdighet, plassering, jord, vanning, gjødsling, beskjæring, vinterdekking, sykdommer og skadedyr, oppgaver (ikon, periode, notat), lenke til Wikipedia og «Vis på kartet» eller «Plasser på kartet».
- **Rediger:** alle felter, legg til og fjern oppgaver, velg kartfarge.
- **Slett** med bekreftelse («Slett for godt»).
- **Wikipedia-lenke:** søk på no.wikipedia.org. Bibliotekplanter søker på biblioteknavnet, andre på visningsnavnet.
- **Tom tilstand:** «Hagen er tom foreløpig» med knapp til Legg til.

## 8. Plan-fanen

- **Årsstripe:** 12 søyler der høyden viser antall oppgaver. En liten blomst står over inneværende måned. Trykk på en måned viser bare den.
- **Filtre:** plante og oppgavetype. «Nullstill filtre» vises når noe er valgt.
- **Månedskort januar–desember:** oppgavene grupperes per type med bare plantenavn, f.eks. «Vinterdekking: rododendron, hortensia». Detaljene står på plantekortet. Inneværende måned er uthevet.
- **Perioder over årsskiftet** (f.eks. november–mars) vises i begge ender av året.
- **Oppgavetyper** utledes av oppgaveteksten med ordlister: Beskjæring, Gjødsling, Vanning, Vinterdekking, Plantevern, Stell og deling, Annet (se `typeFor` i referansen).

## 9. Kart-fanen

**Visning**
- Kartet åpner over husstandens adresse, zoomet inn på eiendommen.
- Bakgrunn, velg én: **Topografisk kart** eller **Terreng** (skyggerelieff fra lidar).
- Lag av og på: **Eget bilde** (hvis lastet opp) og **Eiendomsgrenser**. Bakgrunn og lag velges under knappen **Kartlag**, og valget huskes på telefonen.
- Knip og dra for å zoome og flytte. I tillegg zoomknapper og «Til eiendommen». Kartet roterer ikke; nord er alltid opp.
- Alle kontroller ligger **over** kartet.
- Svarer ikke et lag fra Kartverket, står det «Fikk ikke hentet Terreng fra Kartverket akkurat nå» over kartet.
- **Kreditering** vises alltid i hjørnet: «© Kartverket» med lenke. Når eget bilde vises, også bildets kildetekst.

**Punkter**
- Hver plante kan ha flere punkter. Punktene tegnes som små blomstnåler i plantens farge.
- Trykk på et punkt viser et infokort under kartet: navn, latinsk navn, sted, plantedato, herdighet, notater, oppgaver, Wikipedia-lenke og «Endre plassering». Trykk på tomt kart lukker det.
- Teller: «5 planter plassert · 9 punkter» og «3 planter er ikke plassert ennå».
- På plantekortet står **«Plasser på kartet»** når planten ikke har punkter, ellers **«Vis på kartet»**, som åpner Kart-fanen med planten valgt.

**Plasseringsmodus** (for én plante, åpnes fra plantekort, infokort eller etter «Legg til»)
- Kontroller over kartet: **Lagre plasseringen**, fargevelger (8 farger), **Der jeg står**, **Angre siste**, **Fjern alle** og telleren «3 punkter».
- Trykk på kartet legger til et punkt. Trykk på et av plantens egne punkter fjerner det.
- Andre planters punkter vises dempet.
- Ingenting lagres før «Lagre plasseringen». Lukker man med endringer, spør appen først.

**Posisjon**
- Knappen **Min posisjon** viser en blå prikk der telefonen er, med en ring for hvor usikker posisjonen er, og flytter kartet dit. Nøyaktigheten står ved knappene, f.eks. «± 6 m». Trykk igjen slår den av.
- **Der jeg står** i plasseringsmodus legger et punkt der telefonen er. Appen venter opptil 15 sekunder på en posisjon som er bedre enn ± 15 m. Blir den ikke det, forklarer appen og tilbyr «Legg til likevel» eller «Prøv igjen».
- Posisjonen brukes bare mens appen er åpen og knappen er på. Den lagres aldri, bortsett fra som punkter brukeren selv lagrer.
- Nettleseren spør om lov første gang. Sier brukeren nei, eller finnes ikke posisjonen, forklarer appen hvorfor på norsk.

## 10. Eget bilde over kartet

- Husstanden kan laste opp **ett** bilde (JPG eller PNG). Det skaleres ned til maks 2000 piksler før opplasting.
- **Legg på plass:** bildet legges midt i kartutsnittet. Brukeren drar for å flytte, kniper eller bruker knapper for å skalere, og justerer gjennomsiktighet med en glidebryter. Eiendomsgrensene vises som hjelp. Så trykker brukeren **Lagre plasseringen**.
- Bildet antas å peke mot nord. Rotasjon kommer senere, og feltet finnes allerede i databasen.
- **Kildetekst** er påkrevd. Standard er «© norgeibilder.no».
- **Bytt bilde** og **Fjern bilde.** Punktene påvirkes ikke, siden de har egne koordinater.
- Bildet lagres privat, slik at bare husstandens medlemmer kan se det.
- En kort veiledning i appen forklarer hvordan man tar et skjermbilde av eiendommen fra norgeibilder.no.

## 11. Plantebiblioteket

- 45 vanlige norske hageplanter ligger i `src/data/bibliotek.json` med alias, herdighet, plassering, jord, vanning, gjødsling, beskjæring (når og hvordan), vinterdekking, sykdommer og **minimum** skjøtsel.
- **Minimum** betyr bare stell planten tar skade av å ikke få. Aldri avblomstring, luking eller generell inspeksjon. Null oppgaver er gyldig og vises som «Ingen faste oppgaver».
- Innholdet er hentet fra 1.2 (`BIBLIOTEK` i referansen).

## 12. Datamodell

Koordinater lagres som lengde og bredde (WGS84).

| Tabell | Felter |
| --- | --- |
| `husstander` | id, navn, adresse, lon, lat, invitasjonskode, opprettet_tid |
| `medlemmer` | husstand_id, bruker_id, visningsnavn, opprettet_tid |
| `planter` | id, husstand_id, navn, latinsk_navn, sted, plantedato, notater, herdighet, plassering, jord, vanning, gjodsling, beskjaering_naar, beskjaering_hvordan, vinterdekking, sykdommer, farge, kilde (bibliotek/manuell), bibliotek_navn, opprettet_av, opprettet_tid, endret_av, endret_tid |
| `oppgaver` | id, plante_id, tekst, mnd_fra, mnd_til, gjentas (arlig/manedlig/ukentlig), notat, rekkefolge |
| `punkter` | id, plante_id, lon, lat, opprettet_tid |
| `kartbilder` | id, husstand_id, fil_sti, min_lon, min_lat, max_lon, max_lat, rotasjon_grader (0 i 2.0), gjennomsiktighet, kildetekst, endret_av, endret_tid |

- Alle tabeller har tilgangsregler (RLS): man ser og endrer bare data i egen husstand.
- `privat.kodeforsok` teller feil forsøk på invitasjonskoder (sperre mot gjetting). Hjelpefunksjonene for tilgang ligger også i skjemaet `privat`.
- `kilde` er forberedt for AI-oppslag senere. `oppgaver` er en egen tabell, slik at avkryssing kan legges til uten ombygging.

## 13. Utseende

- **Palett:** papir `#F1F3EA`, kort `#FBFCF7`, skog `#26402C`, mose `#5B7553`, bark `#7A6248`, oker `#B08A3E`, rose `#A25F6B`, rose lys `#F4E6E8`, tekst `#232922`, dempet `#6B7266`, kant `#DDE0D2`, varsel `#8C4A2F`, varsel lys `#F5E4DD`, varsel kant `#E4D3CB`.
- **Kartfarger:** `#FFFFFF`, `#B08A3E`, `#A25F6B` (standard), `#C0392B`, `#2E6FA8`, `#7D4FA0`, `#2F9E93`, `#DD7A2E`.
- **Typografi:** serif til overskrifter og plantenavn, kursiv serif til latinske navn, monospace til tellere og perioder.
- **Blomstmotivet** (fem kronblad og senter) brukes i medaljonger, kartnåler, årsstripen og lasteindikatoren.
- Bunnfaner 64 px høye med plass til hjemknappen (safe area). Trykkflater minst 44 px. Ingen emoji. Respekterer «redusert bevegelse».
- Bunntekst: «Rådene er et utgangspunkt – vurder dem mot deres eget mikroklima og herdighetssone.»

## 14. Utenfor 2.0

**Versjon 2.1**
- **Eksport til kalender (.ics):** heldagsoppgaver som gjentas (årlig, eller månedlig/ukentlig innenfor periodens måneder), varsel kl. 15 dagen før, linjer brettet til maks 75 byte. Hele planen eller valgte planter.
- **Eksport til Excel (.xlsx):** tre ark (Skjøtselsplan, Planter, Årsoversikt), første rad frosset.
- **Hjerter:** rosa knapp i toppen med teller for måneden. Mottakerne ser «Kirsten sendte deg et hjerte i går» med «Send tilbake».

**Versjon 2.2**
- Installerbar app (PWA) og publisering på Google Play via Trusted Web Activity.
- Sletting av konto i appen, personvernerklæring og datasikkerhetsskjema.

**Senere, én om gangen**
- Rotasjon av eget bilde, flere bilder (f.eks. per år)
- Bed og hekker tegnet som flater og linjer
- Avkryssing av utførte oppgaver (hvem og når), påminnelser
- AI-oppslag for planter utenfor biblioteket
- Lag for lokal høyde (våte og tørre partier), sanntidsoppdatering, bruk uten nett

## 15. Endringer fra 1.2

| 1.2 | 2.0 |
| --- | --- |
| Data i Claude-artifactens lagring | Supabase |
| «Jeg er Jakob/Kirsten» | Innlogging og husstander |
| Lagre-knapp og sikkerhetslagring | Automatisk lagring med status |
| Flyfoto bakt inn i koden | Åpne kartlag og eget opplastet bilde |
| Punkter relativt til bildet | Punkter med ekte koordinater |
| AI-oppslag | Utenfor 2.0 (feltet `kilde` er klart) |
| Eksport og hjerter | Versjon 2.1 |
