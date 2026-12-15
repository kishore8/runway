-- 028: stories for the India game (lib/india). Each row is one story as plain JSON (shape: lib/india/systems/stories.ts).
-- The server reads active rows, checks each one, and falls back to the stories built into the code if none load.
-- Only the server (service role) reads or writes; players never touch this table. Safe to run twice.

create table if not exists public.india_stories (
  key text primary key check (key ~ '^[a-z0-9-]+$'),
  story jsonb not null,
  active boolean not null default true,
  sectors text[],               -- for finding stories by business; the story's own "when" still decides
  note text,                    -- for whoever writes them: what it teaches, where it came from
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists india_stories_active on public.india_stories (active);

alter table public.india_stories enable row level security;
-- no policies: only the server's service role can read or write.

-- check: select count(*) from public.india_stories;
