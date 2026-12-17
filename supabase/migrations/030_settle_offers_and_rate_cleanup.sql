-- 030: friend sales settle both companies together, and old rate-limit rows are really deleted. Safe to run twice.

-- ---------- selling a company to a friend ----------
-- The buyer pays, the seller's game ends and the offer closes in one transaction: all of it happens or none of it.
-- The server works out both new states; the versions make sure neither company moved since it was read.
-- Returns 'ok', 'closed' (the offer is no longer open) or 'changed' (a company was saved meanwhile: read again).
create or replace function public.settle_offer(p_offer uuid, p_buyer uuid, p_buyer_version int, p_buyer_patch jsonb, p_seller uuid, p_seller_version int, p_seller_patch jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform 1 from company_offers where id = p_offer and status = 'open' and from_game = p_buyer and to_game = p_seller for update;
  if not found then return 'closed'; end if;
  -- lock both companies in a fixed order, so two sales at once cannot wait on each other
  perform 1 from games where id in (p_buyer, p_seller) order by id for update;
  select count(*) into n from games
   where status = 'active' and ((id = p_buyer and version = p_buyer_version) or (id = p_seller and version = p_seller_version));
  if n <> 2 then return 'changed'; end if;

  update games g set
    state = x.p->'state', version = g.version + 1, updated_at = now(),
    peak_arr = coalesce((x.p->>'peak_arr')::bigint, g.peak_arr),
    trophies = coalesce((x.p->>'trophies')::int, g.trophies),
    defense = coalesce((x.p->>'defense')::int, g.defense),
    listed = coalesce((x.p->>'listed')::boolean, g.listed),
    status = coalesce(x.p->>'status', g.status),
    ending = coalesce(x.p->>'ending', g.ending),
    ended_at = coalesce((x.p->>'ended_at')::timestamptz, g.ended_at),
    worth = coalesce((x.p->>'worth')::bigint, g.worth)
  from (values (p_buyer, p_buyer_patch), (p_seller, p_seller_patch)) as x(id, p)
  where g.id = x.id;

  update company_offers set status = 'accepted', decided_at = now() where id = p_offer;
  -- the sold company is gone: every other offer for it or from it ends
  update company_offers set status = 'expired', decided_at = now() where status = 'open' and (to_game = p_seller or from_game = p_seller);
  return 'ok';
end $$;
revoke all on function public.settle_offer(uuid, uuid, int, jsonb, uuid, int, jsonb) from public, anon, authenticated;
grant execute on function public.settle_offer(uuid, uuid, int, jsonb, uuid, int, jsonb) to service_role;

-- ---------- rate-limit rows ----------
-- A bucket is "epoch / window", so its size depends on the window. The old clean-up compared every bucket with minutes:
-- 10-second rows (every game action) were never deleted, and the running one-day row (the game's daily AI cap) was
-- deleted each night. Rows now carry the time they were made. Rows already there count from today.
alter table public.rate_hits add column if not exists at timestamptz not null default now();

create or replace function public.cleanup_old(p_batch int default 20000)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a int; t int; d int; n int; o int; r int; x int;
begin
  delete from game_actions where id in (select id from game_actions where created_at < now() - interval '30 days' limit p_batch);
  get diagnostics a = row_count;
  delete from ad_tickets where id in (select id from ad_tickets where created_at < now() - interval '7 days' limit p_batch);
  get diagnostics t = row_count;
  delete from daily_usage where day < (now() - interval '60 days')::date;
  get diagnostics d = row_count;
  delete from news where id in (select id from news where created_at < now() - interval '14 days' limit p_batch);
  get diagnostics n = row_count;
  delete from ops_events where id in (select id from ops_events where at < now() - interval '30 days' limit p_batch);
  get diagnostics o = row_count;
  -- the longest window is one day, so two days is always past it; a bigger batch, because these rows come fastest
  delete from rate_hits where (key, bucket) in (select key, bucket from rate_hits where at < now() - interval '2 days' limit p_batch * 10);
  get diagnostics r = row_count;
  delete from raids where id in (select id from raids where seen and created_at < now() - interval '30 days' limit p_batch);
  get diagnostics x = row_count;
  return jsonb_build_object('game_actions', a, 'ad_tickets', t, 'daily_usage', d, 'news', n, 'ops_events', o, 'rate_hits', r, 'raids', x);
end $$;
revoke all on function public.cleanup_old(int) from public, anon, authenticated;
