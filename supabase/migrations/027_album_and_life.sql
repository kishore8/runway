-- The founder's playbook album and life.
-- album: lesson cards collected across companies ({id, t: the lesson, ti: where you met it, a: the skill area}), at most 400.
-- earned: what the founder has taken home from all exits so far (game money), which decides where they live.
alter table public.profiles add column if not exists album jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists earned bigint not null default 0;
