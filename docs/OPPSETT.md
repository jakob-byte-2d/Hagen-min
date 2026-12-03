# Oppsett av tjenestene

Engangsoppsett av det som ligger utenfor koden. Ingen nøkler eller passord fra disse stegene skal inn i repoet eller i en chat.

## Supabase-prosjektet

- **Prosjekt:** `hagen-min` i organisasjonen j-byte-2d (region eu-west-1)
- **URL og publiserbar nøkkel:** ligger i `.env` i repoet. De er offentlige by design, og tilgangen styres av RLS.
- **Database:** settes opp av migreringene i `supabase/migrations/`. Nye endringer legges alltid til som en ny migreringsfil, og filnavnet får samme versjonsnummer som i Supabase.
- **Innlogging:** Authentication → Sign In / Providers → **Allow anonymous sign-ins** må være slått på. Appen bruker ikke e-post.

## GitHub Pages

- **Source:** GitHub Actions
- **Custom domain:** `hage.byte2d.no`, med Enforce HTTPS
- **DNS:** CNAME `hage` → `jakob-byte-2d.github.io`

## Teste tilgangsreglene lokalt

`supabase/tests/kjor.sh` kjører migreringene og tilgangstestene mot en lokal Postgres med en etterligning av Supabase:

```
PGHOST=/sti/til/socket PGPORT=5432 PGUSER=postgres supabase/tests/kjor.sh
```
