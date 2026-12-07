-- Flytter hjelpefunksjonene for tilgang ut av API-et.
-- Alt i public kan kalles via /rest/v1/rpc, så funksjoner som bare
-- tilgangsreglene trenger, hører hjemme i et eget skjema.
-- Tilgangsreglene peker til funksjonene direkte og følger med automatisk.

create schema if not exists privat;
revoke all on schema privat from public;
grant usage on schema privat to authenticated;

alter function public.er_medlem(uuid) set schema privat;
alter function public.plante_er_min(uuid) set schema privat;
alter function public.husstand_fra_sti(text) set schema privat;
alter function public.lag_kode() set schema privat;

-- Funksjonene som kaller hjelperne, oppdateres til nytt skjema.
create or replace function public.opprett_husstand(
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
  values (trim(p_navn), coalesce(trim(p_adresse), ''), p_lon, p_lat, privat.lag_kode())
  returning id into ny;
  insert into public.medlemmer (husstand_id, bruker_id, visningsnavn)
  values (ny, bruker, trim(p_visningsnavn));
  return ny;
end;
$$;

create or replace function public.ny_invitasjonskode(p_husstand uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  kode text;
begin
  if not privat.er_medlem(p_husstand) then
    raise exception 'Du har ikke tilgang til denne husstanden.';
  end if;
  update public.husstander set invitasjonskode = privat.lag_kode()
  where id = p_husstand
  returning invitasjonskode into kode;
  return kode;
end;
$$;
