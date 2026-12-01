-- The daily dilemma: one founder decision a day, the same for everyone. One vote per player per day.
-- Server-only like the other tables: row level security on, no grants to the public roles.
create table if not exists public.dilemma_votes (
  day int not null,                -- India-time day number (days since 1970-01-01 IST)
  user_id uuid not null references auth.users(id) on delete cascade,
  choice smallint not null check (choice between 0 and 4),
  created_at timestamptz not null default now(),
  primary key (day, user_id)
);
alter table public.dilemma_votes enable row level security;
revoke all on public.dilemma_votes from anon, authenticated;

-- Everyone's split for a day, and how the people in your leagues chose (names only, no ids).
create or replace function public.dilemma_stats(p_day int, p_user uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'counts', coalesce((select jsonb_object_agg(choice::text, n) from (select choice, count(*) n from dilemma_votes where day = p_day group by choice) x), '{}'::jsonb),
    'mine', (select choice from dilemma_votes where day = p_day and user_id = p_user),
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object('name', p.display_name, 'choice', v.choice))
      from dilemma_votes v
      join profiles p on p.id = v.user_id
      where v.day = p_day and v.user_id <> p_user and v.user_id in (
        select m2.user_id from league_members m1 join league_members m2 on m2.league_id = m1.league_id where m1.user_id = p_user
      )
    ), '[]'::jsonb)
  )
$$;
revoke all on function public.dilemma_stats(int, uuid) from public, anon, authenticated;
