-- Scenarios written on /admin/market: any story with its own choices, sent once, every week or every month.
alter table public.market_shocks drop constraint if exists market_shocks_kind_check;
alter table public.market_shocks add constraint market_shocks_kind_check check (kind in ('cost_up', 'cost_down', 'demand_up', 'demand_down', 'story'));
alter table public.market_shocks add column if not exists card jsonb;
alter table public.market_shocks add column if not exists every text not null default 'once' check (every in ('once', 'week', 'month'));
alter table public.market_shocks add column if not exists stage text not null default 'campus' check (stage in ('campus', 'garage', 'all'));
alter table public.market_shocks add constraint market_shocks_story_card check (kind <> 'story' or card is not null);
