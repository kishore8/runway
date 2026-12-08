-- People you collect: the founder's crew.
-- crew: people from past companies who trusted you or grew with you (name, role, trait, experience,
--       the company they came from), at most 20. Up to three offer to join each new company.
alter table public.profiles add column if not exists crew jsonb not null default '[]'::jsonb;
