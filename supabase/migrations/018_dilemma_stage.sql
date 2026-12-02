-- Daily dilemmas now match the player's stage (start, grow, scale, public), so on one day different
-- players can see different dilemmas. Record which one each vote was for, and count only that one.
alter table public.dilemma_votes add column if not exists dilemma text not null default '';

create or replace function public.dilemma_stats_v2(p_day int, p_user uuid, p_dilemma text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'counts', coalesce((select jsonb_object_agg(choice::text, n) from (select choice, count(*) n from dilemma_votes where day = p_day and dilemma = p_dilemma group by choice) x), '{}'::jsonb),
    'mine', (select choice from dilemma_votes where day = p_day and user_id = p_user),
    'mineId', (select dilemma from dilemma_votes where day = p_day and user_id = p_user),
    'friends', coalesce((
      select jsonb_agg(jsonb_build_object('name', p.display_name, 'choice', v.choice))
      from dilemma_votes v
      join profiles p on p.id = v.user_id
      where v.day = p_day and v.dilemma = p_dilemma and v.user_id <> p_user and v.user_id in (
        select m2.user_id from league_members m1 join league_members m2 on m2.league_id = m1.league_id where m1.user_id = p_user
      )
    ), '[]'::jsonb)
  )
$$;
revoke all on function public.dilemma_stats_v2(int, uuid, text) from public, anon, authenticated;
