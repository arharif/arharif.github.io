-- Require a fresh native Auth OTP session and an operator-approved mailbox.
-- Existing drafts, media and publishing policies keep their shared guard.
update x1_private.accounts
set minimum_session_at = greatest(minimum_session_at, statement_timestamp()),
    approved_factor = null, bootstrap_verifier = null
where role = 'administrator';

create or replace function x1_private.eligible_publisher(subject uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select subject is not null and exists (
    select 1
    from auth.users u
    join x1_private.publishing_identities a on a.email = lower(u.email)
    join auth.identities i on i.user_id = u.id and i.provider = 'email'
      and lower(i.identity_data->>'email') = a.email
    where u.id = subject and u.email_confirmed_at is not null
      and not coalesce(u.is_anonymous, false)
      and (u.banned_until is null or u.banned_until <= statement_timestamp())
      and nullif(u.phone, '') is null and u.phone_confirmed_at is null
      and not exists (
        select 1 from auth.identities alternate
        where alternate.user_id = u.id and alternate.provider = 'phone'
      )
  )
$$;

-- Supabase records a generic 'otp' AMR for email and phone. Publishers must
-- have confirmed email-only identities so SMS cannot satisfy the publishing rule.
create function x1_private.native_email_otp_session() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.id
  from auth.sessions s
  where s.user_id = auth.uid() and s.id = x1_private.live_session()
    and x1_private.eligible_publisher(s.user_id)
    and auth.jwt()->>'aal' = 'aal1' and s.aal::text = 'aal1'
    and s.factor_id is null and s.oauth_client_id is null
    and s.created_at > statement_timestamp() - interval '8 hours'
    and exists (
      select 1 from auth.mfa_amr_claims m
      where m.session_id = s.id and m.authentication_method = 'otp'
    )
    and not exists (
      select 1 from auth.mfa_amr_claims m
      where m.session_id = s.id and m.authentication_method is distinct from 'otp'
    )
$$;
revoke all on function x1_private.native_email_otp_session() from public, anon, authenticated, service_role;

create or replace function x1_private.publishing() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from x1_private.privileged_sessions p
    where p.session_id = x1_private.native_email_otp_session()
      and exists (select 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator' and not suspended)
      and p.last_activity_at > statement_timestamp() - interval '15 minutes'
  )
$$;

create or replace function x1_private.account_access() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('role', case
    when auth.uid() is null then 'expired'
    when exists (select 1 from x1_private.accounts where user_id = auth.uid() and suspended)
      or exists (select 1 from auth.users where id = auth.uid() and banned_until > statement_timestamp()) then 'suspended'
    when x1_private.live_session() is null then 'expired'
    else coalesce((select role from x1_private.accounts where user_id = auth.uid()), 'registered') end,
    'publishing', x1_private.publishing())
$$;

create or replace function public.is_x1_owner() returns boolean
language sql stable security invoker set search_path = '' as $$
  select x1_private.publishing()
$$;

create or replace function x1_private.touch_privileged_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  current_session uuid;
  observed_at timestamptz := statement_timestamp();
begin
  current_session := x1_private.native_email_otp_session();
  if current_session is null then return false; end if;

  -- A verified address already approved in the private registry can receive its
  -- first role when it presents a fresh OTP. Existing access decisions win.
  insert into x1_private.accounts(user_id, role)
    select auth.uid(), 'administrator' from auth.sessions
    where id = current_session and created_at > observed_at - interval '5 minutes'
    on conflict(user_id) do nothing;
  if found then
    insert into x1_private.access_events (subject, event) values (auth.uid(), 'publishing_email_identity_activated');
  end if;
  perform 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator' and not suspended for update;
  if not found or x1_private.native_email_otp_session() is distinct from current_session then return false; end if;

  if exists (select 1 from x1_private.privileged_sessions where session_id = current_session) then
    update x1_private.privileged_sessions set last_activity_at = observed_at
      where session_id = current_session and last_activity_at > observed_at - interval '15 minutes';
    return found;
  end if;
  if not exists (
    select 1 from auth.sessions where id = current_session and created_at > observed_at - interval '5 minutes'
  ) then return false; end if;
  insert into x1_private.privileged_sessions (session_id, last_activity_at) values (current_session, observed_at);
  insert into x1_private.access_events (subject, event) values (auth.uid(), 'publishing_native_otp_activated');
  return true;
end
$$;

create or replace function x1_private.revoke_current_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare current_session uuid;
begin
  perform 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator' for update;
  if not found then return false; end if;
  current_session := x1_private.live_session();
  if current_session is null then return false; end if;
  -- A revocation before activation must also prevent later activation.
  insert into x1_private.privileged_sessions (session_id, last_activity_at) values (current_session, '-infinity')
    on conflict(session_id) do update set last_activity_at = '-infinity';
  return true;
end
$$;

create or replace function x1_private.authorize_publishing_identity(address text, approved_totp uuid default null)
returns boolean language plpgsql set search_path = '' as $$
declare subject uuid;
begin
  if approved_totp is not null then raise exception 'Publishing identities use email verification'; end if;
  select u.id into subject from auth.users u
    where lower(u.email) = lower(btrim(address)) and x1_private.eligible_publisher(u.id)
    for update;
  if not found then return false; end if;
  if exists (select 1 from x1_private.accounts where user_id = subject and suspended) then
    raise exception 'Review the suspended account before reactivating access';
  end if;
  insert into x1_private.accounts(user_id, role, minimum_session_at)
    values (subject, 'administrator', statement_timestamp())
    on conflict(user_id) do update set role = 'administrator',
      minimum_session_at = excluded.minimum_session_at, approved_factor = null, bootstrap_verifier = null;
  insert into x1_private.access_events(subject, event) values (subject, 'publishing_email_identity_authorized');
  return true;
end
$$;

-- Retire the custom issuer and grants. Retain its private tables for rollback
-- without preserving any usable codes or previous publishing sessions.
revoke execute on function public.x1_publishing_email_step(text,uuid,uuid,uuid,text) from service_role;
revoke execute on function x1_private.email_step(text,uuid,uuid,uuid,text) from service_role;
update x1_private.email_challenges set digest = null, delivered = false;
update x1_private.email_sessions set last_activity_at = '-infinity';
update x1_private.privileged_sessions set last_activity_at = '-infinity';
