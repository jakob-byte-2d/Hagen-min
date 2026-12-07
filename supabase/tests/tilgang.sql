-- Tester tilgangsreglene (RLS) og husstandsfunksjonene.
-- Tre brukere: Anna og Bjørn i samme husstand, Cecilie i en annen.
\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'anna@eksempel.no'),
  ('00000000-0000-4000-8000-00000000000b', 'bjorn@eksempel.no'),
  ('00000000-0000-4000-8000-00000000000c', 'cecilie@eksempel.no'),
  ('00000000-0000-4000-8000-00000000000d', null);

create function pg_temp.som(bruker text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', bruker, false);
$$;

set role authenticated;

-- Anna oppretter husstand
select pg_temp.som('00000000-0000-4000-8000-00000000000a');
select set_config('test.h1', public.opprett_husstand('Hagen min', 'Testveien 1', 10.7, 59.9, 'Anna')::text, false);
do $$ begin
  assert (select count(*) from public.husstander) = 1, 'Anna skal se sin husstand';
  assert (select invitasjonskode ~ '^[A-HJ-KM-NP-Z2-9]{6}$' from public.husstander), 'Koden skal være 6 gyldige tegn';
end $$;
select set_config('test.kode', (select invitasjonskode from public.husstander), false);

-- Anna kan ikke opprette en husstand til
do $$ begin
  perform public.opprett_husstand('Hytta', '', null, null, 'Anna');
  raise exception 'FEIL: Anna fikk opprette to husstander';
exception when others then
  if sqlerrm like 'FEIL:%' then raise; end if;
  assert sqlerrm = 'Du er allerede med i en husstand.', sqlerrm;
end $$;

-- Bjørn blir med via kode (små bokstaver og mellomrom tåles)
select pg_temp.som('00000000-0000-4000-8000-00000000000b');
do $$ begin
  assert public.bli_med(lower(' ' || current_setting('test.kode') || ' '), 'Bjørn') = current_setting('test.h1')::uuid,
    'Bjørn skal havne i Annas husstand';
  assert (select count(*) from public.medlemmer) = 2, 'Bjørn skal se to medlemmer';
end $$;

-- Feil kode gir null, og etter 10 feil i timen sperres brukeren
select pg_temp.som('00000000-0000-4000-8000-00000000000c');
do $$ begin
  assert public.bli_med('ZZZZZZ', 'Cecilie') is null, 'Feil kode skal gi null';
end $$;
select pg_temp.som('00000000-0000-4000-8000-00000000000d');
do $$ begin
  for i in 1..10 loop
    assert public.bli_med('ZZZZZZ', 'Gjetter') is null, 'Feil kode skal gi null';
  end loop;
  perform public.bli_med(current_setting('test.kode'), 'Gjetter');
  raise exception 'FEIL: gjetteren slapp inn etter 10 feil forsøk';
exception when others then
  if sqlerrm like 'FEIL:%' then raise; end if;
  assert sqlerrm = 'For mange feil forsøk. Vent en time og prøv igjen.', sqlerrm;
end $$;
do $$ begin
  assert (select count(*) from public.medlemmer) = 0, 'Gjetteren skal ikke være med noe sted';
end $$;
select pg_temp.som('00000000-0000-4000-8000-00000000000c');

-- Cecilie oppretter egen husstand
select set_config('test.h2', public.opprett_husstand('Cecilies hage', '', null, null, 'Cecilie')::text, false);

-- Anna legger inn en plante med oppgave og punkt
select pg_temp.som('00000000-0000-4000-8000-00000000000a');
do $$
declare p uuid;
begin
  insert into public.planter (husstand_id, navn, kilde, opprettet_av)
  values (current_setting('test.h1')::uuid, 'Rododendron', 'bibliotek', '00000000-0000-4000-8000-00000000000c')
  returning id into p;
  perform set_config('test.p1', p::text, false);
  insert into public.oppgaver (plante_id, tekst, mnd_fra, mnd_til) values (p, 'Gjødsle', 4, 5);
  insert into public.punkter (plante_id, lon, lat) values (p, 10.70001, 59.90001);
  assert (select opprettet_av from public.planter where id = p) = '00000000-0000-4000-8000-00000000000a',
    'opprettet_av settes av databasen, ikke av appen';
end $$;

-- Appen lagrer oppgaver med egne id-er og upsert, og fjerner bortvalgte med «not in».
-- Begge må virke under RLS og tåle å kjøres to ganger.
do $$
declare p uuid := current_setting('test.p1')::uuid;
begin
  for i in 1..2 loop
    insert into public.oppgaver (id, plante_id, tekst, mnd_fra, mnd_til, rekkefolge)
    values ('22222222-2222-4222-8222-222222222221', p, 'Beskjær', 4, 4, 1),
           ('22222222-2222-4222-8222-222222222222', p, 'Vann', 6, 8, 2)
    on conflict (id) do update set tekst = excluded.tekst, mnd_fra = excluded.mnd_fra,
      mnd_til = excluded.mnd_til, rekkefolge = excluded.rekkefolge;
  end loop;
  assert (select count(*) from public.oppgaver where plante_id = p) = 3, 'upsert to ganger skal gi 3 oppgaver';
  delete from public.oppgaver where plante_id = p
    and id not in ('22222222-2222-4222-8222-222222222221', '22222222-2222-4222-8222-222222222222');
  assert (select count(*) from public.oppgaver where plante_id = p) = 2, 'bortvalgt oppgave skal fjernes';
  insert into public.planter (id, husstand_id, navn)
  values ('33333333-3333-4333-8333-333333333333', current_setting('test.h1')::uuid, 'Med egen id');
  begin
    insert into public.planter (id, husstand_id, navn)
    values ('33333333-3333-4333-8333-333333333333', current_setting('test.h1')::uuid, 'Med egen id');
    raise exception 'FEIL: samme plante-id ble godtatt to ganger';
  exception when unique_violation then null;
  end;
  delete from public.planter where id = '33333333-3333-4333-8333-333333333333';
end $$;

-- Bjørn ser og endrer planten, og blir registrert som siste endrer
select pg_temp.som('00000000-0000-4000-8000-00000000000b');
do $$ begin
  assert (select count(*) from public.planter) = 1, 'Bjørn skal se planten';
  assert (select count(*) from public.oppgaver) = 2, 'Bjørn skal se oppgavene';
  assert (select count(*) from public.punkter) = 1, 'Bjørn skal se punktet';
  update public.planter set notater = 'Fra mor' where id = current_setting('test.p1')::uuid;
  assert (select endret_av from public.planter) = '00000000-0000-4000-8000-00000000000b', 'endret_av skal være Bjørn';
  assert (select opprettet_av from public.planter) = '00000000-0000-4000-8000-00000000000a', 'opprettet_av skal ikke endres';
end $$;

-- Når Anna legger til et punkt, blir hun siste endrer av planten
select pg_temp.som('00000000-0000-4000-8000-00000000000a');
do $$ begin
  insert into public.punkter (plante_id, lon, lat) values (current_setting('test.p1')::uuid, 10.70002, 59.90002);
  assert (select endret_av from public.planter) = '00000000-0000-4000-8000-00000000000a', 'nytt punkt skal røre planten';
end $$;

-- Plasseringsmodus lagrer farge og punkter med egne id-er og upsert, og fjerner bortvalgte
-- med «not in». Alt må virke under RLS og tåle å kjøres to ganger.
select pg_temp.som('00000000-0000-4000-8000-00000000000b');
do $$
declare p uuid := current_setting('test.p1')::uuid;
begin
  for i in 1..2 loop
    update public.planter set farge = '#2E6FA8' where id = p;
    insert into public.punkter (id, plante_id, lon, lat)
    values ('44444444-4444-4444-8444-444444444441', p, 10.70003, 59.90003),
           ('44444444-4444-4444-8444-444444444442', p, 10.70004, 59.90004)
    on conflict (id) do update set plante_id = excluded.plante_id, lon = excluded.lon, lat = excluded.lat;
  end loop;
  assert (select count(*) from public.punkter where plante_id = p) = 4, 'upsert to ganger skal gi 4 punkter';
  delete from public.punkter where plante_id = p
    and id not in ('44444444-4444-4444-8444-444444444441', '44444444-4444-4444-8444-444444444442');
  assert (select count(*) from public.punkter where plante_id = p) = 2, 'bortvalgte punkter skal fjernes';
  assert (select farge from public.planter where id = p) = '#2E6FA8', 'fargen skal lagres';
  assert (select endret_av from public.planter where id = p) = '00000000-0000-4000-8000-00000000000b',
    'Bjørn skal være siste endrer etter plasseringen';
end $$;

-- Cecilie ser ingenting fra Annas husstand og kan ikke endre noe der
select pg_temp.som('00000000-0000-4000-8000-00000000000c');
do $$
declare n int;
begin
  assert (select count(*) from public.husstander) = 1, 'Cecilie skal bare se sin egen husstand';
  assert (select count(*) from public.medlemmer) = 1, 'Cecilie skal bare se seg selv';
  assert (select count(*) from public.planter) = 0, 'Cecilie skal ikke se Annas plante';
  assert (select count(*) from public.oppgaver) = 0, 'Cecilie skal ikke se Annas oppgaver';
  assert (select count(*) from public.punkter) = 0, 'Cecilie skal ikke se Annas punkter';
  update public.planter set navn = 'Hacket' where id = current_setting('test.p1')::uuid;
  get diagnostics n = row_count;
  assert n = 0, 'Cecilie skal ikke kunne endre Annas plante';
  delete from public.punkter;
  get diagnostics n = row_count;
  assert n = 0, 'Cecilie skal ikke kunne slette Annas punkter';
end $$;

do $$ begin
  insert into public.planter (husstand_id, navn) values (current_setting('test.h1')::uuid, 'Inntrenger');
  raise exception 'FEIL: Cecilie fikk legge plante i Annas husstand';
exception when insufficient_privilege then null;
end $$;

do $$ begin
  insert into public.oppgaver (plante_id, tekst, mnd_fra, mnd_til) values (current_setting('test.p1')::uuid, 'Inntrenger', 1, 1);
  raise exception 'FEIL: Cecilie fikk legge oppgave på Annas plante';
exception when insufficient_privilege then null;
end $$;

do $$ begin
  insert into public.punkter (id, plante_id, lon, lat)
  values ('44444444-4444-4444-8444-444444444441', current_setting('test.p1')::uuid, 0, 0)
  on conflict (id) do update set lon = excluded.lon, lat = excluded.lat;
  raise exception 'FEIL: Cecilie fikk flytte et av Annas punkter';
exception when insufficient_privilege then null;
end $$;

do $$ begin
  perform public.ny_invitasjonskode(current_setting('test.h1')::uuid);
  raise exception 'FEIL: Cecilie fikk ny kode for Annas husstand';
exception when others then
  if sqlerrm like 'FEIL:%' then raise; end if;
end $$;

-- Ingen kan lage medlemskap eller husstand direkte, eller endre invitasjonskoden for hånd
do $$ begin
  insert into public.medlemmer (husstand_id, bruker_id, visningsnavn)
  values (current_setting('test.h1')::uuid, '00000000-0000-4000-8000-00000000000c', 'Cecilie');
  raise exception 'FEIL: direkte innsetting i medlemmer ble godtatt';
exception when insufficient_privilege then null;
end $$;

select pg_temp.som('00000000-0000-4000-8000-00000000000a');
do $$ begin
  update public.husstander set invitasjonskode = 'AAAAAA';
  raise exception 'FEIL: invitasjonskoden kunne endres direkte';
exception when insufficient_privilege then null;
end $$;

do $$
declare gammel text; ny text;
begin
  select invitasjonskode into gammel from public.husstander;
  ny := public.ny_invitasjonskode(current_setting('test.h1')::uuid);
  assert ny <> gammel and (select invitasjonskode from public.husstander) = ny, 'Ny kode skal erstatte den gamle';
  update public.husstander set navn = 'Hagen vår';
  update public.medlemmer set visningsnavn = 'Anna M' where bruker_id = '00000000-0000-4000-8000-00000000000a';
  assert (select visningsnavn from public.medlemmer where bruker_id = '00000000-0000-4000-8000-00000000000a') = 'Anna M',
    'Anna skal kunne endre eget visningsnavn';
end $$;

-- Anna kan ikke endre Bjørns visningsnavn
do $$
declare n int;
begin
  update public.medlemmer set visningsnavn = 'Tull' where bruker_id = '00000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  assert n = 0, 'Anna skal ikke kunne endre Bjørns visningsnavn';
end $$;

-- Fjerne medlemmer: andre i egen husstand, ikke seg selv, ikke i andres husstand
select pg_temp.som('00000000-0000-4000-8000-00000000000c');
do $$
declare n int;
begin
  delete from public.medlemmer where bruker_id = '00000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  assert n = 0, 'Cecilie skal ikke kunne fjerne Bjørn';
  delete from public.medlemmer where bruker_id = '00000000-0000-4000-8000-00000000000c';
  get diagnostics n = row_count;
  assert n = 0, 'Cecilie skal ikke kunne fjerne seg selv';
end $$;

select pg_temp.som('00000000-0000-4000-8000-00000000000a');
select set_config('test.kode', (select invitasjonskode from public.husstander), false);
do $$
declare n int;
begin
  delete from public.medlemmer where bruker_id = '00000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  assert n = 1, 'Anna skal kunne fjerne Bjørn';
end $$;
select pg_temp.som('00000000-0000-4000-8000-00000000000b');
do $$ begin
  assert (select count(*) from public.planter) = 0, 'Bjørn skal ikke se planter etter å ha blitt fjernet';
  assert public.bli_med(lower(current_setting('test.kode')), 'Bjørn') = current_setting('test.h1')::uuid,
    'Bjørn skal kunne bli med igjen med koden';
end $$;
select pg_temp.som('00000000-0000-4000-8000-00000000000a');

-- Lagringsbøtta: bare egen husstands mappe
do $$ begin
  insert into storage.objects (bucket_id, name) values ('kartbilder', current_setting('test.h1') || '/flyfoto.jpg');
end $$;

select pg_temp.som('00000000-0000-4000-8000-00000000000c');
do $$ begin
  assert (select count(*) from storage.objects) = 0, 'Cecilie skal ikke se Annas bilde';
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('kartbilder', current_setting('test.h1') || '/inntrenger.jpg');
  raise exception 'FEIL: Cecilie fikk laste opp i Annas mappe';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('kartbilder', 'ikke-en-id/bilde.jpg');
  raise exception 'FEIL: opplasting utenfor husstandsmappe ble godtatt';
exception when insufficient_privilege then null;
end $$;

-- Hjelpefunksjonene kan ikke brukes til å lage koder direkte
do $$ begin
  perform privat.lag_kode();
  raise exception 'FEIL: innlogget bruker fikk kalle lag_kode';
exception when insufficient_privilege then null;
end $$;

-- Ikke innlogget: ingenting
reset role;
set role anon;
select pg_temp.som('');
do $$ begin
  perform 1 from public.planter;
  raise exception 'FEIL: anon fikk lese planter';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform public.opprett_husstand('X', '', null, null, 'X');
  raise exception 'FEIL: anon fikk kalle opprett_husstand';
exception when insufficient_privilege then null;
end $$;

reset role;
\echo 'Alle tilgangstester bestått.'
