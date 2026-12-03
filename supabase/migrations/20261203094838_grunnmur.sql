-- Hagen min 2.0 – grunnmur
-- Seks tabeller, tilgangsregler (RLS) og privat lagringsbøtte for kartbilder.
-- Alle data tilhører en husstand. Man ser og endrer bare data i egen husstand.

-- ─────────────────────────────────────────────────────────────
-- Tabeller
-- ─────────────────────────────────────────────────────────────

create table public.husstander (
  id               uuid primary key default gen_random_uuid(),
  navn             text not null check (char_length(navn) between 1 and 80),
  adresse          text not null default '',
  lon              double precision check (lon between -180 and 180),
  lat              double precision check (lat between -90 and 90),
  invitasjonskode  text not null unique,
  opprettet_tid    timestamptz not null default now()
);

create table public.medlemmer (
  husstand_id    uuid not null references public.husstander (id) on delete cascade,
  bruker_id      uuid not null references auth.users (id) on delete cascade,
  visningsnavn   text not null check (char_length(visningsnavn) between 1 and 40),
  opprettet_tid  timestamptz not null default now(),
  primary key (husstand_id, bruker_id)
);
create index medlemmer_bruker_idx on public.medlemmer (bruker_id);

create table public.planter (
  id                   uuid primary key default gen_random_uuid(),
  husstand_id          uuid not null references public.husstander (id) on delete cascade,
  navn                 text not null check (char_length(navn) between 1 and 120),
  latinsk_navn         text not null default '',
  sted                 text not null default '',
  plantedato           date,
  notater              text not null default '',
  herdighet            text not null default '',
  plassering           text not null default '',
  jord                 text not null default '',
  vanning              text not null default '',
  gjodsling            text not null default '',
  beskjaering_naar     text not null default '',
  beskjaering_hvordan  text not null default '',
  vinterdekking        text not null default '',
  sykdommer            text not null default '',
  farge                text not null default '#A25F6B' check (farge ~ '^#[0-9A-Fa-f]{6}$'),
  kilde                text not null default 'manuell' check (kilde in ('bibliotek', 'manuell', 'ai')),
  bibliotek_navn       text,
  opprettet_av         uuid references auth.users (id) on delete set null,
  opprettet_tid        timestamptz not null default now(),
  endret_av            uuid references auth.users (id) on delete set null,
  endret_tid           timestamptz not null default now()
);
create index planter_husstand_idx on public.planter (husstand_id);

create table public.oppgaver (
  id          uuid primary key default gen_random_uuid(),
  plante_id   uuid not null references public.planter (id) on delete cascade,
  tekst       text not null check (char_length(tekst) between 1 and 200),
  mnd_fra     smallint not null check (mnd_fra between 1 and 12),
  mnd_til     smallint not null check (mnd_til between 1 and 12),
  gjentas     text not null default 'arlig' check (gjentas in ('arlig', 'manedlig', 'ukentlig')),
  notat       text not null default '',
  rekkefolge  integer not null default 0
);
create index oppgaver_plante_idx on public.oppgaver (plante_id);

create table public.punkter (
  id             uuid primary key default gen_random_uuid(),
  plante_id      uuid not null references public.planter (id) on delete cascade,
  lon            double precision not null check (lon between -180 and 180),
  lat            double precision not null check (lat between -90 and 90),
  opprettet_tid  timestamptz not null default now()
);
create index punkter_plante_idx on public.punkter (plante_id);

-- Ett bilde per husstand i 2.0 (unique). Rektangelet er nordvendt; rotasjon kommer senere.
create table public.kartbilder (
  id                uuid primary key default gen_random_uuid(),
  husstand_id       uuid not null unique references public.husstander (id) on delete cascade,
  fil_sti           text not null,
  min_lon           double precision not null,
  min_lat           double precision not null,
  max_lon           double precision not null,
  max_lat           double precision not null,
  rotasjon_grader   double precision not null default 0,
  gjennomsiktighet  real not null default 0.7 check (gjennomsiktighet between 0 and 1),
  kildetekst        text not null default '© norgeibilder.no' check (char_length(kildetekst) between 1 and 120),
  endret_av         uuid references auth.users (id) on delete set null,
  endret_tid        timestamptz not null default now(),
  check (min_lon < max_lon and min_lat < max_lat)
);

-- ─────────────────────────────────────────────────────────────
-- Hjelpefunksjoner for tilgang
-- ─────────────────────────────────────────────────────────────

create function public.er_medlem(h uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.medlemmer m
    where m.husstand_id = h and m.bruker_id = (select auth.uid())
  );
$$;

create function public.plante_er_min(p uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.planter pl
    join public.medlemmer m on m.husstand_id = pl.husstand_id
    where pl.id = p and m.bruker_id = (select auth.uid())
  );
$$;

-- Første mappe i en filsti i lagringsbøtta er husstandens id: «<husstand_id>/bilde.jpg».
create function public.husstand_fra_sti(sti text)
returns uuid
language sql immutable set search_path = ''
as $$
  select case
    when split_part(sti, '/', 1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then split_part(sti, '/', 1)::uuid
  end;
$$;

-- Invitasjonskode: 6 tegn uten forvekslbare tegn (ikke 0/O, 1/I/L).
-- Bruker gen_random_uuid(), som henter tilfeldighet fra en sikker kilde.
create function public.lag_kode()
returns text
language plpgsql volatile set search_path = ''
as $$
declare
  tegn constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  byter bytea;
  kode text;
begin
  loop
    byter := uuid_send(gen_random_uuid());
    kode := '';
    for i in 0..5 loop
      kode := kode || substr(tegn, 1 + (get_byte(byter, i) % length(tegn)), 1);
    end loop;
    exit when not exists (select 1 from public.husstander where invitasjonskode = kode);
  end loop;
  return kode;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Husstand: opprett, bli med, ny kode (eneste måter å lage medlemskap på)
-- ─────────────────────────────────────────────────────────────

create function public.opprett_husstand(
  p_navn text, p_adresse text, p_lon double precision, p_lat double precision, p_visningsnavn text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  bruker uuid := auth.uid();
  ny uuid;
begin
  if bruker is null then
    raise exception 'Du er ikke logget inn.';
  end if;
  if exists (select 1 from public.medlemmer where bruker_id = bruker) then
    raise exception 'Du er allerede med i en husstand.';
  end if;
  insert into public.husstander (navn, adresse, lon, lat, invitasjonskode)
  values (trim(p_navn), coalesce(trim(p_adresse), ''), p_lon, p_lat, public.lag_kode())
  returning id into ny;
  insert into public.medlemmer (husstand_id, bruker_id, visningsnavn)
  values (ny, bruker, trim(p_visningsnavn));
  return ny;
end;
$$;

create function public.bli_med(p_kode text, p_visningsnavn text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  bruker uuid := auth.uid();
  h uuid;
begin
  if bruker is null then
    raise exception 'Du er ikke logget inn.';
  end if;
  if exists (select 1 from public.medlemmer where bruker_id = bruker) then
    raise exception 'Du er allerede med i en husstand.';
  end if;
  select id into h from public.husstander where invitasjonskode = upper(trim(p_kode));
  if h is null then
    raise exception 'Fant ingen husstand med den koden.';
  end if;
  insert into public.medlemmer (husstand_id, bruker_id, visningsnavn)
  values (h, bruker, trim(p_visningsnavn));
  return h;
end;
$$;

create function public.ny_invitasjonskode(p_husstand uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  kode text;
begin
  if not public.er_medlem(p_husstand) then
    raise exception 'Du har ikke tilgang til denne husstanden.';
  end if;
  update public.husstander set invitasjonskode = public.lag_kode()
  where id = p_husstand
  returning invitasjonskode into kode;
  return kode;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Hvem og når: settes av databasen, ikke av appen
-- ─────────────────────────────────────────────────────────────

create function public.sett_opprettet()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.opprettet_av := auth.uid();
  new.opprettet_tid := now();
  new.endret_av := auth.uid();
  new.endret_tid := now();
  return new;
end;
$$;

create function public.sett_endret()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_table_name = 'planter' then
    new.opprettet_av := old.opprettet_av;
    new.opprettet_tid := old.opprettet_tid;
  end if;
  new.endret_av := auth.uid();
  new.endret_tid := now();
  return new;
end;
$$;

-- Endringer i oppgaver og punkter teller som en endring av planten.
create function public.ror_plante()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.planter set endret_tid = now()
  where id = case when tg_op = 'DELETE' then old.plante_id else new.plante_id end;
  return null;
end;
$$;

create trigger planter_opprettet before insert on public.planter
  for each row execute function public.sett_opprettet();
create trigger planter_endret before update on public.planter
  for each row execute function public.sett_endret();
create trigger kartbilder_endret before insert or update on public.kartbilder
  for each row execute function public.sett_endret();
create trigger oppgaver_ror after insert or update or delete on public.oppgaver
  for each row execute function public.ror_plante();
create trigger punkter_ror after insert or update or delete on public.punkter
  for each row execute function public.ror_plante();

-- ─────────────────────────────────────────────────────────────
-- Rettigheter og RLS
-- ─────────────────────────────────────────────────────────────

alter table public.husstander enable row level security;
alter table public.medlemmer  enable row level security;
alter table public.planter    enable row level security;
alter table public.oppgaver   enable row level security;
alter table public.punkter    enable row level security;
alter table public.kartbilder enable row level security;

-- Ikke-innloggede får ingenting.
revoke all on public.husstander, public.medlemmer, public.planter,
              public.oppgaver, public.punkter, public.kartbilder from anon;

-- Husstander lages bare via opprett_husstand. Medlemmer kan endre navn og adresse.
revoke insert, update, delete on public.husstander from authenticated;
grant select on public.husstander to authenticated;
grant update (navn, adresse, lon, lat) on public.husstander to authenticated;

create policy husstander_les on public.husstander for select to authenticated
  using (public.er_medlem(id));
create policy husstander_endre on public.husstander for update to authenticated
  using (public.er_medlem(id)) with check (public.er_medlem(id));

-- Medlemskap lages bare via opprett_husstand og bli_med. Man kan endre eget visningsnavn.
revoke insert, update, delete on public.medlemmer from authenticated;
grant select on public.medlemmer to authenticated;
grant update (visningsnavn) on public.medlemmer to authenticated;

create policy medlemmer_les on public.medlemmer for select to authenticated
  using (public.er_medlem(husstand_id));
create policy medlemmer_endre_eget on public.medlemmer for update to authenticated
  using (bruker_id = (select auth.uid())) with check (bruker_id = (select auth.uid()));

-- Planter og kartbilder: alt innenfor egen husstand.
grant select, insert, update, delete on public.planter, public.kartbilder to authenticated;

create policy planter_les on public.planter for select to authenticated
  using (public.er_medlem(husstand_id));
create policy planter_ny on public.planter for insert to authenticated
  with check (public.er_medlem(husstand_id));
create policy planter_endre on public.planter for update to authenticated
  using (public.er_medlem(husstand_id)) with check (public.er_medlem(husstand_id));
create policy planter_slett on public.planter for delete to authenticated
  using (public.er_medlem(husstand_id));

create policy kartbilder_les on public.kartbilder for select to authenticated
  using (public.er_medlem(husstand_id));
create policy kartbilder_ny on public.kartbilder for insert to authenticated
  with check (public.er_medlem(husstand_id));
create policy kartbilder_endre on public.kartbilder for update to authenticated
  using (public.er_medlem(husstand_id)) with check (public.er_medlem(husstand_id));
create policy kartbilder_slett on public.kartbilder for delete to authenticated
  using (public.er_medlem(husstand_id));

-- Oppgaver og punkter: via planten.
grant select, insert, update, delete on public.oppgaver, public.punkter to authenticated;

create policy oppgaver_les on public.oppgaver for select to authenticated
  using (public.plante_er_min(plante_id));
create policy oppgaver_ny on public.oppgaver for insert to authenticated
  with check (public.plante_er_min(plante_id));
create policy oppgaver_endre on public.oppgaver for update to authenticated
  using (public.plante_er_min(plante_id)) with check (public.plante_er_min(plante_id));
create policy oppgaver_slett on public.oppgaver for delete to authenticated
  using (public.plante_er_min(plante_id));

create policy punkter_les on public.punkter for select to authenticated
  using (public.plante_er_min(plante_id));
create policy punkter_ny on public.punkter for insert to authenticated
  with check (public.plante_er_min(plante_id));
create policy punkter_endre on public.punkter for update to authenticated
  using (public.plante_er_min(plante_id)) with check (public.plante_er_min(plante_id));
create policy punkter_slett on public.punkter for delete to authenticated
  using (public.plante_er_min(plante_id));

-- Funksjoner: bare innloggede, og bare de som er ment å kalles fra appen.
revoke execute on function public.er_medlem(uuid), public.plante_er_min(uuid),
  public.husstand_fra_sti(text), public.lag_kode(),
  public.opprett_husstand(text, text, double precision, double precision, text),
  public.bli_med(text, text), public.ny_invitasjonskode(uuid),
  public.sett_opprettet(), public.sett_endret(), public.ror_plante()
  from public, anon;
revoke execute on function public.lag_kode() from authenticated;
grant execute on function public.er_medlem(uuid), public.plante_er_min(uuid),
  public.husstand_fra_sti(text),
  public.opprett_husstand(text, text, double precision, double precision, text),
  public.bli_med(text, text), public.ny_invitasjonskode(uuid)
  to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Lagringsbøtte for kartbilder (privat)
-- Filsti: «<husstand_id>/<filnavn>»
-- ─────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kartbilder', 'kartbilder', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy kartbilder_fil_les on storage.objects for select to authenticated
  using (bucket_id = 'kartbilder' and public.er_medlem(public.husstand_fra_sti(name)));
create policy kartbilder_fil_ny on storage.objects for insert to authenticated
  with check (bucket_id = 'kartbilder' and public.er_medlem(public.husstand_fra_sti(name)));
create policy kartbilder_fil_endre on storage.objects for update to authenticated
  using (bucket_id = 'kartbilder' and public.er_medlem(public.husstand_fra_sti(name)))
  with check (bucket_id = 'kartbilder' and public.er_medlem(public.husstand_fra_sti(name)));
create policy kartbilder_fil_slett on storage.objects for delete to authenticated
  using (bucket_id = 'kartbilder' and public.er_medlem(public.husstand_fra_sti(name)));
