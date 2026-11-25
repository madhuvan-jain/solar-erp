begin;

-- Phone numbers are contact details until SMS verification is introduced. Existing installations
-- used them as a unique, unverified identity and must stop blocking shared numbers.
alter table public.user_phones drop constraint if exists user_phones_phone_key;
update public.app_config set trial_needs_sms = false where id = 1;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select p.role from public.profiles p join auth.users u on u.id = p.id
  where p.id = auth.uid() and p.active
$$;

create or replace function public.my_business() returns uuid
language sql stable security definer set search_path = public as $$
  select p.business_id from public.profiles p join auth.users u on u.id = p.id
  where p.id = auth.uid() and p.active
$$;

create or replace function public.claim_trial(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  b uuid;
  u record;
  sms boolean := coalesce((select trial_needs_sms from public.app_config where id = 1), false);
  keys text[];
begin
  select id into b from public.businesses where owner_id = p_user order by created_at limit 1;
  if b is null then return; end if;
  select email, email_confirmed_at, phone, phone_confirmed_at into u from auth.users where id = p_user;
  if u.email_confirmed_at is null then return; end if;
  keys := array_remove(array[
    public.trial_key('email', u.email),
    public.trial_key('phone', case
      when sms and u.phone_confirmed_at is not null and coalesce(u.phone, '') <> '' then '+' || ltrim(u.phone, '+')
      else null end)
  ], null);
  perform pg_advisory_xact_lock(hashtext('trial-claims'));
  if exists (select 1 from public.trial_claims where key = any(keys) and business_id is distinct from b) then
    update public.businesses set trial_ends = least(trial_ends, now()), trial_refused = true where id = b and not trial_refused;
  else
    insert into public.trial_claims (key, business_id) select k, b from unnest(keys) k on conflict (key) do nothing;
  end if;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := public.to_mobile(new.raw_user_meta_data->>'phone');
  v_code text := upper(trim(coalesce(new.raw_user_meta_data->>'join_code', '')));
  v_name text := left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)), 120);
  v_business uuid;
begin
  if v_phone is null then raise exception 'ERP: Enter a valid 10-digit Indian mobile number.'; end if;
  if v_code <> '' then
    select id into v_business from public.businesses where join_code = v_code;
    if v_business is null then raise exception 'ERP: No business has this company code. Check the code with your admin.'; end if;
    insert into public.profiles (id, name, email, role, business_id) values (new.id, v_name, new.email, 'pending', v_business);
  else
    insert into public.businesses (owner_id, name)
      values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'business_name'), ''), v_name), 120))
      returning id into v_business;
    insert into public.profiles (id, name, email, role, business_id) values (new.id, v_name, new.email, 'admin', v_business);
  end if;
  insert into public.user_phones (id, phone) values (new.id, v_phone);
  insert into public.user_business (user_id, business_id) values (new.id, v_business) on conflict (user_id) do nothing;
  perform public.claim_trial(new.id);
  return new;
end $$;

create or replace function public.set_user_phone(p_id uuid, p_phone text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := public.to_mobile(p_phone); me uuid := auth.uid();
begin
  if me is null then raise exception 'ERP: Please sign in again.'; end if;
  if p_id is distinct from me and public.my_role() is distinct from 'admin' then
    raise exception 'ERP: Only an admin can change another user''s mobile number.';
  end if;
  if v is null then raise exception 'ERP: Enter a valid 10-digit Indian mobile number.'; end if;
  if not exists (select 1 from public.profiles where id = p_id and business_id = public.my_business()) then raise exception 'ERP: This user no longer exists.'; end if;
  if p_id = me and exists (select 1 from public.user_phones where id = me and phone <> v) and not public.recent_email_code() then
    raise exception 'ERP: Confirm with the code we emailed you first.';
  end if;
  insert into public.user_phones (id, phone) values (p_id, v) on conflict (id) do update set phone = excluded.phone;
end $$;

commit;
