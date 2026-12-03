-- Pair separate native password and email Auth sessions for Publishing Studio.
-- Supabase still issues AAL1 tokens. The application grants publishing only
-- after verifying both methods against the same approved Auth identity.
create table x1_private.publishing_password_proofs (
  subject_id uuid primary key,
  password_session_id uuid not null,
  proof uuid not null unique,
  issued_at timestamptz not null,
  consumed_at timestamptz
);
alter table x1_private.publishing_password_proofs enable row level security;
revoke all on table x1_private.publishing_password_proofs from public, anon, authenticated, service_role;

alter table x1_private.privileged_sessions add column password_verified_at timestamptz;

create function x1_private.publisher_may_activate(subject uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select x1_private.eligible_publisher(subject) and not exists (
    select 1 from x1_private.accounts a where a.user_id = subject
      and (a.role <> 'administrator' or a.suspended)
  )
$$;

create function x1_private.is_publishing_password_session(sid uuid, subject uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions s where s.id = sid and s.user_id = subject
      and s.aal::text = 'aal1' and s.factor_id is null and s.oauth_client_id is null
      and s.created_at > statement_timestamp() - interval '15 minutes'
      and (s.not_after is null or s.not_after > statement_timestamp())
      and s.created_at >= coalesce((select minimum_session_at from x1_private.accounts where user_id = subject), '-infinity'::timestamptz)
      and exists (select 1 from auth.mfa_amr_claims m where m.session_id = sid and m.authentication_method = 'password')
      and not exists (select 1 from auth.mfa_amr_claims m where m.session_id = sid and m.authentication_method is distinct from 'password')
  )
$$;

create function x1_private.begin_publishing_email() returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  sid uuid := x1_private.live_session();
  subject uuid := auth.uid();
  issued timestamptz := statement_timestamp();
  next_proof uuid;
begin
  if auth.jwt()->>'aal' is distinct from 'aal1'
    or not x1_private.publisher_may_activate(subject)
    or not x1_private.is_publishing_password_session(sid, subject) then return null; end if;

  -- The native mail service keeps one current code per mailbox. Match that
  -- lifecycle with one bounded row per approved identity.
  insert into x1_private.publishing_password_proofs as p values(subject, sid, gen_random_uuid(), issued, null)
    on conflict(subject_id) do update set password_session_id = excluded.password_session_id,
      proof = excluded.proof, issued_at = excluded.issued_at, consumed_at = null
    where p.issued_at <= issued - interval '60 seconds'
    returning proof into next_proof;
  return next_proof;
end
$$;

create function x1_private.finish_publishing_email(password_proof uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  sid uuid := x1_private.native_email_otp_session();
  subject uuid := auth.uid();
  observed timestamptz := statement_timestamp();
begin
  if sid is null or not x1_private.publisher_may_activate(subject) then return false; end if;

  -- Bind the original password session and the new provider OTP session.
  -- The send and the verification must both follow issuance of the proof.
  update x1_private.publishing_password_proofs p
    set consumed_at = observed
    from auth.sessions email_session, auth.users u
    where p.subject_id = subject and p.proof = password_proof
      and p.consumed_at is null and p.issued_at > observed - interval '5 minutes'
      and email_session.id = sid and email_session.created_at >= p.issued_at
      and u.id = subject and u.recovery_sent_at >= p.issued_at
      and u.recovery_sent_at <= email_session.created_at
      and x1_private.is_publishing_password_session(p.password_session_id, subject);
  if not found then return false; end if;

  insert into x1_private.accounts(user_id, role) values(subject, 'administrator')
    on conflict(user_id) do nothing;
  perform 1 from x1_private.accounts where user_id = subject and role = 'administrator' and not suspended for update;
  if not found or x1_private.native_email_otp_session() is distinct from sid then return false; end if;

  insert into x1_private.privileged_sessions(session_id, last_activity_at, password_verified_at)
    values(sid, observed, observed) on conflict(session_id) do nothing;
  if not found then return false; end if;
  insert into x1_private.access_events (subject, event) values (subject, 'publishing_password_and_email_activated');
  return true;
end
$$;

create function x1_private.can_set_publishing_password() returns boolean
language sql stable security definer set search_path = '' as $$
  select x1_private.publisher_may_activate(auth.uid()) and exists (
    select 1 from auth.sessions s join auth.users u on u.id = s.user_id
    where s.id = x1_private.live_session()
      and s.aal::text = 'aal1' and auth.jwt()->>'aal' = 'aal1'
      and s.factor_id is null and s.oauth_client_id is null
      and u.recovery_sent_at > statement_timestamp() - interval '15 minutes'
      and s.created_at >= u.recovery_sent_at
      and exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method in ('otp','recovery'))
      and not exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method not in ('otp','recovery'))
  )
$$;

create or replace function x1_private.publishing() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from x1_private.privileged_sessions p
    where p.session_id = x1_private.native_email_otp_session()
      and p.password_verified_at is not null
      and p.last_activity_at > statement_timestamp() - interval '15 minutes'
      and exists (select 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator' and not suspended)
  )
$$;

create or replace function x1_private.touch_privileged_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  update x1_private.privileged_sessions set last_activity_at = statement_timestamp()
    where session_id = x1_private.native_email_otp_session()
      and x1_private.publishing()
      and password_verified_at is not null
      and last_activity_at > statement_timestamp() - interval '15 minutes';
  return found;
end
$$;

revoke all on function x1_private.publisher_may_activate(uuid),
  x1_private.is_publishing_password_session(uuid,uuid), x1_private.begin_publishing_email(),
  x1_private.finish_publishing_email(uuid), x1_private.can_set_publishing_password()
  from public, anon, authenticated, service_role;
grant execute on function x1_private.begin_publishing_email(), x1_private.finish_publishing_email(uuid),
  x1_private.can_set_publishing_password() to authenticated;

create function public.x1_begin_publishing_email() returns uuid
language sql volatile security invoker set search_path = '' as $$ select x1_private.begin_publishing_email() $$;
create function public.x1_finish_publishing_email(password_proof uuid) returns boolean
language sql volatile security invoker set search_path = '' as $$ select x1_private.finish_publishing_email(password_proof) $$;
create function public.x1_can_set_publishing_password() returns boolean
language sql stable security invoker set search_path = '' as $$ select x1_private.can_set_publishing_password() $$;
revoke all on function public.x1_begin_publishing_email(), public.x1_finish_publishing_email(uuid),
  public.x1_can_set_publishing_password() from public, anon, authenticated, service_role;
grant execute on function public.x1_begin_publishing_email(), public.x1_finish_publishing_email(uuid),
  public.x1_can_set_publishing_password() to authenticated;
