-- Founder DNA and the next-time pledge.
-- dna: the last few companies, each with how you played (risk, people, control, staying power),
--      your founder type, and whether you kept the pledge you made for it.
-- pledge: the rule you promised to keep in your next company (null when none is waiting).
alter table public.profiles add column if not exists dna jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists pledge text;
alter table public.profiles drop constraint if exists profiles_pledge_ok;
alter table public.profiles add constraint profiles_pledge_ok check (pledge is null or pledge in ('runway', 'promise', 'equity', 'bets'));

-- Friends feed: short news from your league mates' companies, with reactions.
create table if not exists public.friend_feed (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 24),
  company text not null default '' check (char_length(company) <= 40),
  kind text not null check (char_length(kind) <= 16),
  text text not null check (char_length(text) <= 160),
  created_at timestamptz not null default now()
);
create index if not exists friend_feed_user on public.friend_feed (user_id, created_at desc);
alter table public.friend_feed enable row level security;

create table if not exists public.feed_reacts (
  item_id bigint not null references public.friend_feed(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('clap', 'fire', 'oof', 'idea')),
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
alter table public.feed_reacts enable row level security;
-- Both tables are read and written only by the server (service role); no browser policies.
