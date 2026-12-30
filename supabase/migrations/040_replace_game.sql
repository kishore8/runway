-- Starting a company over, in one step.
--
-- The server used to retire the old company with one request, create the new one with a second and, if the second
-- failed, put the old one back with a third. Anything that stopped between the first and the second (the server
-- being restarted, a dropped connection, the third request failing too) left the player with no company at all and
-- their old one marked abandoned.
--
-- This does both in one transaction: either the old company is retired and the new one exists, or nothing changed.
--   p_retire    false on a first launch: nothing is retired, and an active company in the slot makes the insert fail
--   p_expected  the company the player was shown when they confirmed; when given, only that one is retired, and if
--               it is no longer the active company the whole call fails with "saved company changed"
-- Retiring also moves the old company's version on, so a save that was already under way cannot land on it.
create or replace function public.replace_game(
  p_user uuid, p_slot text, p_retire boolean, p_expected uuid,
  p_state jsonb, p_company text, p_sector text, p_city text,
  p_season text default null, p_team_code text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare v_old uuid[]; v_id uuid; v_version int;
begin
  if p_retire then
    with gone as (
      update public.games g
      set status = 'ended', ending = 'abandoned', ended_at = now(), version = g.version + 1
      where g.user_id = p_user and g.status = 'active' and g.slot = p_slot
        and (p_expected is null or g.id = p_expected)
      returning g.id)
    select array_agg(gone.id) into v_old from gone;
    if p_expected is not null and v_old is null then
      raise exception 'saved company changed' using errcode = 'P0002';
    end if;
  end if;
  insert into public.games (user_id, state, company, sector, city, slot, season, team_code)
  values (p_user, p_state, p_company, p_sector, p_city, p_slot, p_season, p_team_code)
  returning id, version into v_id, v_version;
  return jsonb_build_object('id', v_id, 'version', v_version, 'status', 'active', 'retired', coalesce(to_jsonb(v_old), '[]'::jsonb));
end $$;
revoke all on function public.replace_game(uuid, text, boolean, uuid, jsonb, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.replace_game(uuid, text, boolean, uuid, jsonb, text, text, text, text, text) to service_role;
