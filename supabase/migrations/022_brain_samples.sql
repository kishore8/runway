-- 022: training data for the game's brain (engine v2, stage 1).
-- One row per month the brain picked an event: the features it saw (v, in the order of VECTOR_KEYS in
-- lib/engine2/brain/features.ts), the kind of event it chose, and how that game ended.
-- Anonymous on purpose: no user id, only a random id per game. Written by the server (service role) only.

create table if not exists public.brain_samples (
  id bigint generated always as identity primary key,
  game uuid not null,
  mi int not null,
  v real[] not null,
  kind text not null,
  wv int not null default 1,
  country text not null default 'in',
  sector text,
  ending text,
  won boolean not null default false,
  "left" int not null default 0,           -- game months still to play after this sample
  created_at timestamptz not null default now()
);
create index if not exists brain_samples_kind_idx on public.brain_samples (kind, wv);
create index if not exists brain_samples_created_idx on public.brain_samples (created_at);

alter table public.brain_samples enable row level security;
-- no policies: players cannot read or write it; only the server's service role can.

-- check: select to_regclass('public.brain_samples') is not null as brain_samples_ok;
