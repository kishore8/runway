-- What a company's ending pays out, settled once and all together.
--
-- When a company ended, the server saved the ending and then made about a dozen separate reads and writes to the
-- player's profile and score: runs, badges, best ending, lessons, the album, what was earned, crew, founder DNA,
-- reputation. None was checked. If one failed, the rest of that list was lost without a word and never tried again.
-- If the request was cut short, the same. And nothing recorded whether an ending had been paid out at all.
--
-- Now the ending is saved with rewards = 'due' in the same write that ends the company. settle_ending then turns
-- 'due' into 'paid' and makes every change to the profile and the score in one transaction: all of it or none of it,
-- and never twice (a second call finds 'paid' and does nothing). An ending left 'due' is settled the next time the
-- player opens the game.
--
-- Companies that ended before this have rewards = null: they were paid the old way and are left alone. So are
-- abandoned companies, which pay nothing.
alter table public.games add column if not exists rewards text;
do $$ begin
  alter table public.games add constraint games_rewards_check check (rewards is null or rewards in ('due', 'paid'));
exception when duplicate_object then null; end $$;
create index if not exists games_rewards_due on public.games (user_id) where rewards = 'due';

-- p_score    what would go on the leaderboard; kept only if it beats the player's best (worth, then peak revenue)
-- p_profile  the profile's merged lists as they should now stand (badges, lessons, album, crew, dna), the best ending
--            if this one is better, the furthest goal reached, and "pledge": null when a pledge was used up.
--            A key that is absent leaves that column alone.
-- p_rep, p_earned  added to what the profile has
create or replace function public.settle_ending(p_game uuid, p_user uuid, p_score jsonb, p_profile jsonb, p_rep int, p_earned bigint)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.games set rewards = 'paid' where id = p_game and user_id = p_user and rewards = 'due';
  if not found then return false; end if;

  if p_score is not null then
    insert into public.scores as s (user_id, display_name, company, sector, city, ending, worth, peak_arr, updated_at)
    values (p_user, p_score->>'display_name', p_score->>'company', p_score->>'sector', p_score->>'city', p_score->>'ending',
            coalesce((p_score->>'worth')::bigint, 0), coalesce((p_score->>'peak_arr')::bigint, 0), now())
    on conflict (user_id) do update
      set display_name = excluded.display_name, company = excluded.company, sector = excluded.sector, city = excluded.city,
          ending = excluded.ending, worth = excluded.worth, peak_arr = excluded.peak_arr, updated_at = now()
      where excluded.worth > s.worth or (excluded.worth = s.worth and excluded.peak_arr > s.peak_arr);
  end if;

  update public.profiles p set
    runs = p.runs + 1,
    rep = p.rep + coalesce(p_rep, 0),
    earned = p.earned + greatest(coalesce(p_earned, 0), 0),
    badges = case when p_profile ? 'badges' then array(select jsonb_array_elements_text(p_profile->'badges')) else p.badges end,
    lessons = case when p_profile ? 'lessons' then array(select jsonb_array_elements_text(p_profile->'lessons')) else p.lessons end,
    best_ending = case when p_profile ? 'best_ending' then p_profile->>'best_ending' else p.best_ending end,
    best_goal = greatest(p.best_goal, coalesce((p_profile->>'best_goal')::int, 0)),
    album = case when p_profile ? 'album' then p_profile->'album' else p.album end,
    crew = case when p_profile ? 'crew' then p_profile->'crew' else p.crew end,
    dna = case when p_profile ? 'dna' then p_profile->'dna' else p.dna end,
    pledge = case when p_profile ? 'pledge' then p_profile->>'pledge' else p.pledge end
  where p.id = p_user;
  return true;
end $$;
revoke all on function public.settle_ending(uuid, uuid, jsonb, jsonb, int, bigint) from public, anon, authenticated;
grant execute on function public.settle_ending(uuid, uuid, jsonb, jsonb, int, bigint) to service_role;
