-- 039: try an event on your own test accounts before anybody else sees it.
--
-- testers: null for an event everybody gets. Otherwise only these accounts ever see it. The server fills it from the emails
-- in MARKET_TESTERS, never from anything typed on the desk, so a test cannot be aimed at a player.
alter table public.market_events add column if not exists testers uuid[] check (testers is null or cardinality(testers) between 1 and 10);

-- Which of these emails have an account. For the server only.
create or replace function public.market_testers(p_emails text[]) returns table (id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text from auth.users u where lower(u.email) = any (p_emails) and u.email_confirmed_at is not null limit 10
$$;
revoke all on function public.market_testers(text[]) from public, anon, authenticated;
grant execute on function public.market_testers(text[]) to service_role;
