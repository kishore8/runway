-- Runway: security hardening.
-- Run once in the Supabase SQL editor after 001-003. Safe to run again.

-- ---------- shared rate limits ----------
-- Every server instance counts requests in the same table, so limits hold on Vercel,
-- where each request can land on a different instance.
create table if not exists public.rate_hits (
  key text not null,
  bucket bigint not null,          -- window number: floor(epoch seconds / window)
  hits int not null default 0,
  primary key (key, bucket)
);
alter table public.rate_hits enable row level security;   -- no policies: only the server (service role) can touch it

-- Adds one hit and says whether the caller is over the limit.
create or replace function public.rate_hit(p_key text, p_window_s int, p_max int)
returns boolean language plpgsql security definer set search_path = public as $$
declare b bigint := floor(extract(epoch from now()) / greatest(p_window_s, 1)); n int;
begin
  insert into public.rate_hits as r (key, bucket, hits) values (left(p_key, 120), b, 1)
  on conflict (key, bucket) do update set hits = r.hits + 1
  returning hits into n;
  return n > p_max;
end $$;
revoke all on function public.rate_hit(text, int, int) from public, anon, authenticated;

-- Old windows are useless after an hour. With pg_cron enabled (Database > Extensions), schedule:
--   select cron.schedule('trim-rate-hits', '*/15 * * * *',
--     $$delete from public.rate_hits where bucket < floor(extract(epoch from now()) / 60) - 120$$);
-- (buckets from different window sizes are trimmed generously; nothing breaks if a row lingers.)

-- ---------- buying a skin in one step ----------
-- Checks ownership, takes the gems and adds the skin together, so two quick taps
-- can't charge twice or lose a skin.
create or replace function public.buy_skin(p_user uuid, p_skin text, p_cost int)
returns int language plpgsql security definer set search_path = public as $$
declare g int; owned text[];
begin
  select gems, coalesce(skins, array['classic']) into g, owned from public.profiles where id = p_user for update;
  if not found then return -3; end if;
  if p_skin = any(owned) then return -2; end if;
  if g < p_cost then return -1; end if;
  update public.profiles set gems = gems - p_cost, skins = array_append(owned, p_skin), skin = p_skin where id = p_user;
  return g - p_cost;
end $$;
revoke all on function public.buy_skin(uuid, text, int) from public, anon, authenticated;

-- ---------- fair raids ----------
-- Revenge can be used once, and lookups by attacker/defender pair stay fast.
alter table public.raids add column if not exists revenge_used boolean not null default false;
create index if not exists raids_pair on public.raids (attacker, defender, created_at desc);
create index if not exists raids_defender_time on public.raids (defender, created_at desc);
