#!/bin/bash
# Many players saving at once, against a throwaway Postgres on this machine. It builds its own database, applies every
# migration, seeds companies the size of a twelve-year game and runs pgbench. It never takes an address: there is no
# way to point it at the live database.
#   bash scripts/load/run.sh [players] [seconds] [late-game save .json]
# Then it checks that no move was lost or counted twice: every company's version went up once for each move kept.
set -e
PLAYERS=${1:-2000}; SECS=${2:-20}; SAVE=$3
cd "$(dirname "$0")/../.."
BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1); [ -n "$BIN" ] || { echo "Postgres is not installed here"; exit 1; }
DIR=$(mktemp -d); RUN=""; [ "$(id -u)" = 0 ] && { chown postgres "$DIR"; RUN="runuser -u postgres --"; }
$RUN "$BIN/initdb" -D "$DIR/db" -A trust >/dev/null
$RUN "$BIN/pg_ctl" -D "$DIR/db" -o "-p 55432 -k $DIR -c listen_addresses='' -c max_connections=300" -l "$DIR/log" -w start >/dev/null
trap '$RUN "$BIN/pg_ctl" -D "$DIR/db" -m immediate stop >/dev/null; rm -rf "$DIR"' EXIT
unset PGPASSWORD PGHOSTADDR PGSERVICE DATABASE_URL; export PGHOST=$DIR PGPORT=55432 PGUSER=postgres PGDATABASE=postgres
psql -v ON_ERROR_STOP=1 -q -f scripts/ci/supabase-stub.sql >/dev/null
for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -f "$f" >/dev/null 2>"$DIR/err" || { cat "$DIR/err"; exit 1; }; done
if [ -n "$SAVE" ]; then psql -q -c "create table load_save(s jsonb)" ; tr -d '\n' < "$SAVE" | sed 's/\\/\\\\/g' | psql -q -c "copy load_save from stdin"; else psql -q -c "create table load_save as select jsonb_build_object('mi', 1, 'pad', (select string_agg(md5(i::text), '') from generate_series(1, 6000) i)) as s"; fi
psql -v ON_ERROR_STOP=1 -q <<SQL
create table load_players(n int primary key, usr uuid default gen_random_uuid(), game uuid);
insert into load_players(n) select generate_series(1, $PLAYERS);
insert into auth.users(id, email) select usr, n || '@load.test' from load_players;
insert into public.profiles(id, display_name) select usr, 'Load ' || n from load_players on conflict (id) do nothing;
insert into public.games(user_id, state, company, sector, city) select usr, (select s from load_save), 'Load ' || n, 'qcom', 'Pune' from load_players;
update load_players l set game = g.id from public.games g where g.user_id = l.usr;
create table load_start as select id, version from public.games;
analyze;
SQL
echo "players $PLAYERS, save $(psql -Atc "select pg_size_pretty(avg(length(state::text))) from public.games")"
for C in 10 50 100 200; do
  echo "== $C at once"; "$BIN/pgbench" -n -c $C -j 4 -T "$SECS" -D players=$PLAYERS -f scripts/load/save.sql 2>"$DIR/bench" | grep -E "processed:|failed|latency average|tps"
done
echo "== 50 at once on 5 companies (two tabs, many times over)"; "$BIN/pgbench" -n -c 50 -j 4 -T "$SECS" -D players=5 -f scripts/load/save.sql 2>"$DIR/bench" | grep -E "processed:|failed|latency average|tps"
grep -m3 -i "error" "$DIR/bench" && exit 1
psql -At <<'SQL'
select 'moves kept ' || (select count(*) from public.game_actions where type = 'load') || ', versions moved on ' || (select sum(g.version - s.version) from public.games g join load_start s using (id));
select 'companies where the two disagree: ' || count(*) from (select g.id, g.version - s.version as moved, (select count(*) from public.game_actions a where a.game_id = g.id and a.type = 'load') as kept from public.games g join load_start s using (id)) x where moved <> kept;
SQL
