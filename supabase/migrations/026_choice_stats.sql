-- What other founders did: for each story decision, how many players picked each option and how often it went well.
-- Anonymous counts only (no user ids). Server-only like the other tables.
create table if not exists public.choice_stats (
  ev text not null check (char_length(ev) <= 120),      -- the story's title
  c text not null check (char_length(c) <= 120),        -- the option's label
  n int not null default 0,                              -- players who picked it
  good int not null default 0,                           -- of them, how many saw it go well
  updated_at timestamptz not null default now(),
  primary key (ev, c)
);
alter table public.choice_stats enable row level security;
revoke all on public.choice_stats from anon, authenticated;

create or replace function public.bump_choice(p_ev text, p_c text, p_good int)
returns void language sql security definer set search_path = public as $$
  insert into choice_stats (ev, c, n, good) values (left(p_ev, 120), left(p_c, 120), 1, case when p_good > 0 then 1 else 0 end)
  on conflict (ev, c) do update set n = choice_stats.n + 1, good = choice_stats.good + excluded.good, updated_at = now()
$$;
revoke all on function public.bump_choice(text, text, int) from public, anon, authenticated;
