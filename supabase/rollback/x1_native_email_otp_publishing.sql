-- Roll back the authorization functions without reopening a previously revoked
-- session. Re-enable the email provider endpoint only after reviewing access.
begin;

update x1_private.accounts
set minimum_session_at = greatest(minimum_session_at, statement_timestamp())
where role = 'administrator';
update x1_private.privileged_sessions set last_activity_at = '-infinity';

create or replace function x1_private.eligible_publisher(subject uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select subject is not null and exists (
    select 1
    from auth.users u
    join x1_private.publishing_identities a on a.email = lower(u.email)
    join auth.identities i on i.user_id = u.id and i.provider = 'email'
      and lower(i.identity_data->>'email') = a.email
    where u.id = subject and u.email_confirmed_at is not null
      and not coalesce(u.is_anonymous,false)
      and (u.banned_until is null or u.banned_until <= statement_timestamp())
      and nullif(u.encrypted_password,'') is not null
  )
$$;

create or replace function x1_private.authorize_publishing_identity(address text, approved_totp uuid default null)
returns boolean language plpgsql set search_path = '' as $$
declare subject uuid;
begin
  select u.id into subject from auth.users u where lower(u.email) = lower(btrim(address))
    and x1_private.eligible_publisher(u.id) for update;
  if not found then return false; end if;
  if exists (select 1 from x1_private.accounts where user_id = subject and suspended) then
    raise exception 'Reactivate the suspended account through the access review';
  end if;
  if approved_totp is not null then
    perform x1_private.set_access(subject, 'administrator', false, approved_totp);
  else
    insert into x1_private.accounts(user_id, role, minimum_session_at)
      values(subject, 'administrator', statement_timestamp())
      on conflict(user_id) do update set role = 'administrator',
        minimum_session_at = excluded.minimum_session_at, bootstrap_verifier = null;
    insert into x1_private.access_events(subject, event) values(subject, 'publishing_email_authorized');
  end if;
  return true;
end
$$;

create or replace function x1_private.publishing() returns boolean
language sql stable security definer set search_path = '' as $$
  select x1_private.publishing_password_allowed(auth.uid()) and (
    x1_private.email_publishing(x1_private.live_session()) or (
      coalesce(auth.jwt()->>'aal' = 'aal2', false) and exists (
        select 1 from x1_private.privileged_sessions p
        join auth.sessions s on s.id = p.session_id
        join x1_private.accounts a on a.user_id = s.user_id and a.approved_factor = s.factor_id
        join auth.mfa_factors f on f.id = a.approved_factor and f.user_id = a.user_id
        where p.session_id = x1_private.live_session() and a.role = 'administrator'
          and f.factor_type::text = 'totp' and f.status::text = 'verified'
          and s.aal::text = 'aal2' and s.created_at > statement_timestamp() - interval '8 hours'
          and p.last_activity_at > statement_timestamp() - interval '15 minutes'
      )
    )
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
    'publishing', x1_private.publishing()) || coalesce((
      select jsonb_build_object('factor_id', approved_factor) from x1_private.accounts
      where user_id = auth.uid() and role = 'administrator' and approved_factor is not null
        and x1_private.live_session() is not null
    ), '{}'::jsonb)
$$;

create or replace function public.is_x1_owner() returns boolean
language sql stable security invoker set search_path = '' as $$
  select x1_private.account_access()->>'role' = 'administrator'
$$;

create or replace function x1_private.touch_privileged_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  current_session uuid;
  now_at timestamptz := statement_timestamp();
  verified_at timestamptz;
begin
  if auth.uid() is null then return false; end if;
  perform 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator' for update;
  if not found or not x1_private.publishing_password_allowed(auth.uid()) then return false; end if;
  current_session := x1_private.live_session();
  if current_session is null then return false; end if;
  if exists (select 1 from x1_private.email_sessions where session_id = current_session) then
    if not x1_private.email_publishing(current_session) then return false; end if;
    update x1_private.email_sessions set last_activity_at = now_at where session_id = current_session;
    return true;
  end if;
  if auth.jwt()->>'aal' is distinct from 'aal2' then return false; end if;
  select mfa.updated_at into verified_at
    from auth.sessions s
    join x1_private.accounts a on a.user_id = s.user_id and a.approved_factor = s.factor_id
    join auth.mfa_factors f on f.id = a.approved_factor and f.user_id = a.user_id
    join auth.mfa_amr_claims mfa on mfa.session_id = s.id and mfa.authentication_method = 'totp'
    where s.id = current_session and s.aal::text = 'aal2' and s.created_at > now_at - interval '8 hours'
      and f.status::text = 'verified' and f.factor_type::text = 'totp'
      and exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method = 'password')
      and not exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method = 'recovery');
  if not found then return false; end if;
  if exists (select 1 from x1_private.privileged_sessions where session_id = current_session) then
    update x1_private.privileged_sessions set last_activity_at = now_at
      where session_id = current_session and last_activity_at > now_at - interval '15 minutes';
    return found;
  end if;
  if verified_at <= now_at - interval '5 minutes' then return false; end if;
  insert into x1_private.privileged_sessions values (current_session, now_at);
  insert into x1_private.access_events (subject, event) values (auth.uid(), 'privileged_session_started');
  return true;
end
$$;

create or replace function x1_private.revoke_current_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare current_session uuid;
begin
  if auth.uid() is null then return false; end if;
  perform 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator' for update;
  if not found then return false; end if;
  current_session := x1_private.live_session();
  if current_session is null then return false; end if;
  insert into x1_private.email_sessions values(current_session, null, '-infinity')
    on conflict(session_id) do update set last_activity_at = '-infinity';
  update x1_private.email_challenges set delivered = false, digest = null
    where user_id = auth.uid() and session_id = current_session;
  update x1_private.privileged_sessions set last_activity_at = '-infinity' where session_id = current_session;
  return true;
end
$$;

drop function x1_private.native_email_otp_session();

-- The retired custom issuer stays unavailable pending an operator review.
commit;
