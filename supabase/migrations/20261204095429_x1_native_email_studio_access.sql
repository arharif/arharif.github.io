-- Replace the paired credential flow with native email OTP for approved mailboxes.
-- Keep existing authorizations, content, media, and historical session evidence.
alter table x1_private.privileged_sessions add column email_otp_verified_at timestamptz;

create or replace function x1_private.publishing() returns boolean
language sql stable security definer set search_path = '' as $$
  select x1_private.publisher_may_activate(auth.uid()) and exists (
    select 1 from x1_private.privileged_sessions p
    where p.session_id = x1_private.native_email_otp_session()
      and p.email_otp_verified_at is not null
      and p.last_activity_at > statement_timestamp() - interval '15 minutes'
      and exists (select 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator')
  )
$$;

create function x1_private.activate_publishing_email() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  sid uuid := x1_private.native_email_otp_session();
  subject uuid := auth.uid();
  observed_at timestamptz := statement_timestamp();
begin
  if x1_private.publishing() then return true; end if;
  if sid is null or not x1_private.publisher_may_activate(subject) then return false; end if;

  -- GoTrue records issuance of a native sign-in email in recovery_sent_at.
  -- Require a fresh verified email session and an email issued before it.
  if not exists (
    select 1 from auth.sessions s join auth.users u on u.id = s.user_id
    where s.id = sid and u.recovery_sent_at > observed_at - interval '5 minutes'
      and u.recovery_sent_at <= s.created_at and s.created_at <= observed_at
  ) then return false; end if;

  insert into x1_private.accounts (user_id, role) values (subject, 'administrator')
    on conflict (user_id) do nothing;
  perform 1 from x1_private.accounts where user_id = subject and role = 'administrator' and not suspended for update;
  if not found or x1_private.native_email_otp_session() is distinct from sid then return false; end if;

  -- Existing rows can represent expired, revoked, or superseded sessions.
  insert into x1_private.privileged_sessions (session_id, last_activity_at, email_otp_verified_at)
    values (sid, observed_at, observed_at) on conflict (session_id) do nothing;
  if not found then return x1_private.publishing(); end if;

  insert into x1_private.access_events (subject, event) values (subject, 'publishing_native_email_activated');
  return true;
end
$$;

create or replace function x1_private.touch_privileged_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  update x1_private.privileged_sessions set last_activity_at = statement_timestamp()
    where session_id = x1_private.native_email_otp_session()
      and x1_private.publishing() and email_otp_verified_at is not null
      and last_activity_at > statement_timestamp() - interval '15 minutes';
  return found;
end
$$;

create function public.x1_activate_publishing_email() returns boolean
language sql volatile security invoker set search_path = '' as $$ select x1_private.activate_publishing_email() $$;
revoke all on function x1_private.activate_publishing_email(), public.x1_activate_publishing_email()
  from public, anon, authenticated, service_role;
grant execute on function x1_private.activate_publishing_email(), public.x1_activate_publishing_email() to authenticated;

-- Retire the obsolete password pairing and recovery endpoints. Preserve their
-- definitions for the reviewed rollback, with no application role able to call them.
revoke execute on function public.x1_begin_publishing_email(), public.x1_finish_publishing_email(uuid),
  public.x1_can_set_publishing_password(), x1_private.begin_publishing_email(),
  x1_private.finish_publishing_email(uuid), x1_private.can_set_publishing_password() from authenticated;
