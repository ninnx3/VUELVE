-- Tip del mes: me gusta de las usuarias (aviso push a las administradoras) y envío de la notificación el día 1 de cada mes.
create table if not exists public.tip_likes(
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tip_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, tip_id)
);
alter table public.tip_likes enable row level security;
drop policy if exists tip_likes_propios on public.tip_likes;
create policy tip_likes_propios on public.tip_likes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists tip_likes_admins on public.tip_likes;
create policy tip_likes_admins on public.tip_likes for select to authenticated using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
revoke all on public.tip_likes from anon;
grant select, insert, delete on public.tip_likes to authenticated;
grant select on public.tip_likes to service_role;

create or replace function private.push_tip_like() returns trigger language plpgsql security definer set search_path='' as $$
declare s text;
begin
  select hook_secret into s from private.push_cfg where id=1;
  perform net.http_post(url:='https://vzzkzajzzehhxzwonpgv.supabase.co/functions/v1/push',
    headers:=jsonb_build_object('Content-Type','application/json','x-hook',s),
    body:=jsonb_build_object('tabla','tip_likes','user_id',new.user_id,'tip_id',new.tip_id), timeout_milliseconds:=8000);
  return null;
exception when others then return null;
end $$;
revoke all on function private.push_tip_like() from public, anon, authenticated;
drop trigger if exists vuelve_push_tip_like on public.tip_likes;
create trigger vuelve_push_tip_like after insert on public.tip_likes for each row execute function private.push_tip_like();

create or replace function private.push_tips() returns void language plpgsql security definer set search_path='' as $$
declare s text;
begin
  select hook_secret into s from private.push_cfg where id=1;
  perform net.http_post(url:='https://vzzkzajzzehhxzwonpgv.supabase.co/functions/v1/push',
    headers:=jsonb_build_object('Content-Type','application/json','x-hook',s), body:=jsonb_build_object('tabla','tips'), timeout_milliseconds:=20000);
end $$;
revoke all on function private.push_tips() from public, anon, authenticated;
-- Día 1 de cada mes a las 08:03 UTC (09:03 en invierno, 10:03 en verano, hora de Madrid)
select cron.schedule('vuelve-push-tips', '3 8 1 * *', $$select private.push_tips()$$);
