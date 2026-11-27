-- Rewarded ads can now also speed up waiting timers ("skip").
alter table public.ad_tickets drop constraint if exists ad_tickets_kind_check;
alter table public.ad_tickets add constraint ad_tickets_kind_check check (kind in ('wildcard','boost','gems','skip'));
