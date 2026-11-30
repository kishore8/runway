-- Runway: crediting gem purchases exactly once. Safe to run again.
-- Both the browser confirmation and Razorpay's webhook call credit_purchase; whichever comes
-- second finds the purchase already paid and credits nothing.

create index if not exists purchases_user on public.purchases (user_id, created_at desc);

-- Returns the gems credited (0 if this payment was already credited, -1 if the order is unknown
-- or the amount doesn't match what we asked for).
create or replace function public.credit_purchase(p_order text, p_payment text, p_amount int)
returns int language plpgsql security definer set search_path = public as $$
declare u uuid; g int; amt int; st text;
begin
  select user_id, gems, amount_paise, status into u, g, amt, st from purchases where provider_order_id = p_order for update;
  if u is null then return -1; end if;
  if st = 'paid' or st = 'refunded' then return 0; end if;
  if p_amount is distinct from amt then return -1; end if;
  update purchases set status = 'paid', provider_payment_id = p_payment, paid_at = now() where provider_order_id = p_order;
  insert into profiles (id) values (u) on conflict (id) do nothing;
  update profiles set gems = gems + g where id = u;
  return g;
end $$;
revoke all on function public.credit_purchase(text, text, int) from public, anon, authenticated;

-- A refunded payment takes back its gems (never below zero). Returns the gems removed, 0 if already refunded or unknown.
create or replace function public.refund_purchase(p_payment text)
returns int language plpgsql security definer set search_path = public as $$
declare u uuid; g int; st text; have int;
begin
  select user_id, gems, status into u, g, st from purchases where provider_payment_id = p_payment for update;
  if u is null or st <> 'paid' then return 0; end if;
  update purchases set status = 'refunded' where provider_payment_id = p_payment;
  select gems into have from profiles where id = u for update;
  update profiles set gems = greatest(0, gems - g) where id = u;
  return least(g, coalesce(have, 0));
end $$;
revoke all on function public.refund_purchase(text) from public, anon, authenticated;

-- Purchase records must outlive a deleted account (Indian tax law: keep books for 8 years).
-- Deleting an account now unlinks its purchases instead of deleting them.
alter table public.purchases alter column user_id drop not null;
alter table public.purchases drop constraint if exists purchases_user_id_fkey;
alter table public.purchases add constraint purchases_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null;
