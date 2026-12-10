-- Recordatorios de comidas por push. Cada usuaria elige qué comidas y a qué hora (en su zona horaria).
-- No se envía el aviso si esa comida ya está apuntada ese día.
alter table public.push_prefs add column if not exists comidas jsonb not null default '{}'::jsonb;
alter table public.push_prefs add column if not exists tz text;

create table if not exists public.push_comidas_env(
  user_id uuid not null references auth.users(id) on delete cascade,
  slot text not null, fecha date not null, enviado timestamptz not null default now(),
  primary key (user_id, slot, fecha)
);
alter table public.push_comidas_env enable row level security;
revoke all on public.push_comidas_env from anon, authenticated;
grant select, insert, delete on public.push_comidas_env to service_role;

-- Cola: comidas cuya hora llegó en los últimos 20 minutos, no avisadas hoy y aún sin apuntar.
-- Desayuno, comida y cena se saltan si ya están apuntadas; media mañana si ya hay un snack; merienda si ya cenó.
create or replace function public.push_comidas_cola() returns table(user_id uuid, slot text, fecha date)
language sql stable security definer set search_path='' as $$
  with p as (
    select pp.user_id, pp.comidas,
      (now() at time zone coalesce((select z.name from pg_catalog.pg_timezone_names z where z.name=pp.tz limit 1), 'Europe/Madrid')) as ahora
    from public.push_prefs pp
    where pp.comidas <> '{}'::jsonb and exists (select 1 from public.push_subs s where s.user_id=pp.user_id)
  ), c as (
    select p.user_id, e.key as slot, e.value::time as hora, p.ahora, p.ahora::date as fecha
    from p cross join lateral jsonb_each_text(p.comidas) e
    where e.key in ('desayuno','media','comida','merienda','cena') and e.value ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  ), due as (
    select c.* from c
    where c.ahora::time >= c.hora and c.ahora::time < c.hora + interval '20 minutes'
      and not exists (select 1 from public.push_comidas_env x where x.user_id=c.user_id and x.slot=c.slot and x.fecha=c.fecha)
  ), comidas as (
    select due.user_id, due.slot, due.fecha, coalesce((
      select array_agg(distinct f->>'meal')
      from public.user_docs d
      cross join lateral jsonb_array_elements(coalesce(((d.body->>'json')::jsonb) -> to_char(due.fecha,'YYYY-MM-DD') -> 'foods', '[]'::jsonb)) f
      where d.user_id=due.user_id and d.id like 'log~%~' || to_char(due.fecha,'YYYY-MM')
    ), '{}') as hechas
    from due
  )
  select x.user_id, x.slot, x.fecha from comidas x
  where not (case x.slot
    when 'desayuno' then 'Desayuno' = any(x.hechas)
    when 'media' then 'Snack' = any(x.hechas)
    when 'comida' then 'Comida' = any(x.hechas)
    when 'merienda' then 'Cena' = any(x.hechas)
    when 'cena' then 'Cena' = any(x.hechas)
    else false end)
$$;
revoke all on function public.push_comidas_cola() from public, anon, authenticated;
grant execute on function public.push_comidas_cola() to service_role;

create or replace function private.push_comidas() returns void language plpgsql security definer set search_path='' as $$
declare s text;
begin
  delete from public.push_comidas_env where fecha < current_date - 3;
  if not exists (select 1 from public.push_prefs where comidas <> '{}'::jsonb) then return; end if;
  select hook_secret into s from private.push_cfg where id=1;
  perform net.http_post(url:='https://vzzkzajzzehhxzwonpgv.supabase.co/functions/v1/push',
    headers:=jsonb_build_object('Content-Type','application/json','x-hook',s), body:=jsonb_build_object('tabla','comidas'), timeout_milliseconds:=20000);
end $$;
revoke all on function private.push_comidas() from public, anon, authenticated;
select cron.schedule('vuelve-push-comidas', '*/5 * * * *', $$select private.push_comidas()$$);
