-- News that hits a whole trade, sent from /admin/market: "steel is 18% dearer for scooter makers for 5 months".
-- Written and read only by the server (service role). Players never see this table, only the decision it becomes.
create table if not exists public.market_shocks (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('cost_up', 'cost_down', 'demand_up', 'demand_down')),
  title text not null check (char_length(title) between 4 and 80),
  body text not null check (char_length(body) between 10 and 400),
  sectors text[] not null default '{}', -- empty: every trade
  pct int not null check (pct between 5 and 40),
  months int not null check (months between 2 and 12),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists market_shocks_live on public.market_shocks (ends_at) where active;
alter table public.market_shocks enable row level security;
revoke all on public.market_shocks from anon, authenticated;
