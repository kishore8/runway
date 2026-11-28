-- "Ask your team": daily free questions, extra questions from rewarded ads.
-- Also fixes the speed-up ad reward ("skip"), whose daily counter was rejected by this check,
-- so players were told they had hit the daily limit and got nothing.
alter table public.daily_usage drop constraint if exists daily_usage_kind_check;
alter table public.daily_usage add constraint daily_usage_kind_check
  check (kind in ('wildcard','wildcard_bonus','ad_wildcard','ad_boost','ad_gems','ad_interstitial','ad_skip','ask','ask_bonus','ad_ask'));
alter table public.ad_tickets drop constraint if exists ad_tickets_kind_check;
alter table public.ad_tickets add constraint ad_tickets_kind_check check (kind in ('wildcard','boost','gems','skip','ask'));
