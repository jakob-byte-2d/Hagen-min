# Arbeidsregler for Hagen min

Les først:
- `docs/SPEC.md` – hva appen skal gjøre
- `docs/BESLUTNINGER.md` – hva som er bestemt, og hvorfor
- `docs/PLAN.md` – rekkefølgen og hvor vi er nå
- `docs/referanse/` – versjon 1.2 som fasit. Kopier logikk derfra, men bygg aldri fila.

## Regler

1. **Endre bare det som er bedt om.** Ikke rydd, gi nye navn eller forbedre annet underveis. Ser du noe som bør endres, si ifra i stedet.
2. **SPEC.md styrer.** Avviker en endring fra SPEC.md, oppdateres SPEC.md i samme pull request.
3. **Hver pull request ender med en app som bygger**, der testene er grønne og den virker på mobil.
4. **Ren logikk i `src/lib/` skal ha tester** (Vitest).
5. **Repoet er offentlig.** Aldri hemmeligheter (service_role-nøkkel, SMTP-passord), personopplysninger, adresser eller bilder av eiendommer. Klienten får bare Supabase-URL og publiserbar nøkkel, via `.env`.
6. **Databaseendringer kun via migreringsfiler** i `supabase/migrations/`. Hver tabell skal ha RLS, slik at man bare når egen husstand.
7. **Kartlag defineres bare i `src/kart/lag.ts`.** «© Kartverket» skal alltid vises på kartet.
8. **Plantebiblioteket ligger bare i `src/data/bibliotek.json`.**
9. **Gratis drift.** Ikke ta inn tjenester eller pakker som krever betaling eller API-nøkler uten at det er besluttet i BESLUTNINGER.md.

## Språk og navn

- Alt brukeren ser, skrives på bokmål med æøå. Datoer skrives «3. des», klokkeslett «14:32».
- Kode og database bruker norske navn uten æøå: `planter`, `oppgaver`, `mnd_fra`, `gjodsling`. Kommentarer skrives på norsk.

## Design

- Mobil først: én kolonne, maks bredde `max-w-md`, bunnfaner på 64 px med safe area, trykkflater på minst 44 px.
- Bruk fargene fra paletten i Tailwind-temaet, ikke løse fargekoder i komponentene.
- Blomstmotivet kommer fra `src/komponenter/Blomst.tsx`.
- Ingen emoji. Respekter `prefers-reduced-motion`.
- Alle kartkontroller ligger over kartet.

## Struktur

```
src/
  lib/          ren logikk med tester (maneder, dato, oppgavetyper, bibliotek, ics)
  data/         bibliotek.json, Supabase-klient og spørringer
  kart/         kartkomponent, lag.ts, farger.ts
  komponenter/  felles UI (Blomst, Knapp, Kort …)
  faner/        leggtil, planter, kart, plan, husstand, felles (planteskjema)
supabase/
  migrations/
docs/
```

## Kommandoer

- `npm install` – installerer avhengighetene
- `npm run dev` – utviklingsserver
- `npm test` – kjører testene én gang (`npm run test:watch` holder dem gående)
- `npm run build` – typesjekk og produksjonsbygg til `dist/`
- `npm run preview` – viser produksjonsbygget lokalt

GitHub Actions (`.github/workflows/publiser.yml`) kjører test og bygg på hver pull request, og publiserer til https://hage.byte2d.no når main endres.

## Arbeidsflyt

- Én branch og pull request per endring, med navn som `steg-3-planter`. main skal alltid virke.
- Versjoner tagges `v2.0`, `v2.1` og så videre.
- Kryss av i `docs/PLAN.md` når et steg er ferdig.
