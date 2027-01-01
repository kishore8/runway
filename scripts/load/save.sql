-- One move by one player, as lib/game/store.ts does it: read the company, write it back if nobody else has, keep the move.
\set p random(1, :players)
select g.version as v, length(g.state::text) as size from public.games g where g.id = (select game from load_players where n = :p) and g.status = 'active' \gset
with w as (update public.games set state = jsonb_set(state, '{mi}', to_jsonb(:v)), version = :v + 1, updated_at = now() where id = (select game from load_players where n = :p) and version = :v and status = 'active' returning id, user_id)
insert into public.game_actions (game_id, user_id, type, payload) select id, user_id, 'load', '{}' from w;
