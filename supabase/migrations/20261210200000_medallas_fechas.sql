-- Fecha real en que se consigue cada medalla. Las medallas ya conseguidas antes de este cambio
-- se guardan SIN fecha (no se inventa). A partir de ahora, la primera vez que la app ve una medalla
-- conseguida, queda registrada con la fecha de ese día. Las medallas no se pierden nunca.
create table if not exists public.medallas_fechas(
  user_id uuid not null references auth.users(id) on delete cascade,
  k text not null,
  fecha date,
  registrada timestamptz not null default now(),
  primary key (user_id, k)
);
alter table public.medallas_fechas enable row level security;
create policy "medallas_fechas: mias" on public.medallas_fechas for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.medallas_fechas from anon, authenticated;
grant select on public.medallas_fechas to authenticated;

-- Histórico: lo ya conseguido, sin fecha
insert into public.medallas_fechas(user_id, k, fecha)
select u.id, m.k, null from auth.users u cross join lateral private.medallas(u.id) m where m.ok
on conflict do nothing;

-- Registra las medallas nuevas de la usuaria y devuelve {medalla: fecha o null}
create or replace function public.medallas_sync() returns jsonb
language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid();
begin
  if me is null then return '{}'::jsonb; end if;
  insert into public.medallas_fechas(user_id, k, fecha)
  select me, m.k, (now() at time zone 'Europe/Madrid')::date from private.medallas(me) m where m.ok
  on conflict do nothing;
  return coalesce((select jsonb_object_agg(f.k, f.fecha) from public.medallas_fechas f where f.user_id = me), '{}'::jsonb);
end $$;
revoke all on function public.medallas_sync() from public, anon;
grant execute on function public.medallas_sync() to authenticated;
