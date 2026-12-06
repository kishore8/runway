-- Founder DNA and the next-time pledge.
-- dna: the last few companies, each with how you played (risk, people, control, staying power),
--      your founder type, and whether you kept the pledge you made for it.
-- pledge: the rule you promised to keep in your next company (null when none is waiting).
alter table public.profiles add column if not exists dna jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists pledge text;
alter table public.profiles drop constraint if exists profiles_pledge_ok;
alter table public.profiles add constraint profiles_pledge_ok check (pledge is null or pledge in ('runway', 'promise', 'equity', 'bets'));
