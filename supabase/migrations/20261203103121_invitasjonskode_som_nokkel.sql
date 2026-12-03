-- Innlogging uten e-post: brukerne logges inn anonymt, og invitasjonskoden
-- er nøkkelen til husstanden. Denne migreringen
--   1) sperrer for gjetting av koder (maks 10 feil per bruker per time),
--   2) lar medlemmer fjerne andre medlemmer (f.eks. en gammel telefon).

create table privat.kodeforsok (
  bruker_id  uuid not null,
  tid        timestamptz not null default now()
);
create index kodeforsok_bruker_tid_idx on privat.kodeforsok (bruker_id, tid);
alter table privat.kodeforsok enable row level security;
revoke all on privat.kodeforsok from public, anon, authenticated;

-- bli_med returnerer null ved feil kode (i stedet for å kaste feil),
-- slik at forsøket blir lagret og kan telles.
drop function public.bli_med(text, text);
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
  if (select count(*) from privat.kodeforsok
      where bruker_id = bruker and tid > now() - interval '1 hour') >= 10 then
    raise exception 'For mange feil forsøk. Vent en time og prøv igjen.';
  end if;
  select id into h from public.husstander where invitasjonskode = upper(trim(p_kode));
  if h is null then
    insert into privat.kodeforsok (bruker_id) values (bruker);
    delete from privat.kodeforsok where tid < now() - interval '1 day';
    return null;
  end if;
  insert into public.medlemmer (husstand_id, bruker_id, visningsnavn)
  values (h, bruker, trim(p_visningsnavn));
  return h;
end;
$$;
revoke execute on function public.bli_med(text, text) from public, anon;
grant execute on function public.bli_med(text, text) to authenticated;

-- Medlemmer kan fjerne andre i samme husstand, men ikke seg selv
-- (da kunne husstanden bli stående uten medlemmer).
grant delete on public.medlemmer to authenticated;
create policy medlemmer_fjern_andre on public.medlemmer for delete to authenticated
  using (privat.er_medlem(husstand_id) and bruker_id <> (select auth.uid()));
