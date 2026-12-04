-- Both Auth methods must be proven for the same account. GoTrue continues to
-- issue AAL1 tokens. Only this migration's paired grant is accepted by RLS.
revoke execute on function public.x1_activate_publishing_email(),
  x1_private.activate_publishing_email() from authenticated;

update x1_private.accounts
set minimum_session_at = greatest(minimum_session_at, statement_timestamp())
where role = 'administrator';

update x1_private.publishing_password_proofs
set consumed_at = statement_timestamp() where consumed_at is null;

create or replace function x1_private.finish_publishing_email(password_proof uuid) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  sid uuid := x1_private.native_email_otp_session();
  subject uuid := auth.uid();
  observed timestamptz := statement_timestamp();
begin
  if sid is null or not x1_private.publisher_may_activate(subject) then return false; end if;

  -- Atomically consume a fresh challenge from a live password session.
  -- The provider must have issued and verified the email after its creation.
  update x1_private.publishing_password_proofs p set consumed_at = observed
    from auth.sessions email_session, auth.users u
    where p.subject_id = subject and p.proof = password_proof and p.consumed_at is null
      and p.issued_at > observed - interval '5 minutes'
      and email_session.id = sid and email_session.created_at >= p.issued_at
      and u.id = subject and u.recovery_sent_at >= p.issued_at
      and u.recovery_sent_at <= email_session.created_at
      and x1_private.is_publishing_password_session(p.password_session_id, subject);
  if not found then return false; end if;

  insert into x1_private.accounts(user_id, role) values(subject, 'administrator')
    on conflict(user_id) do nothing;
  perform 1 from x1_private.accounts where user_id = subject and role = 'administrator' and not suspended for update;
  if not found or x1_private.native_email_otp_session() is distinct from sid then return false; end if;

  insert into x1_private.privileged_sessions(session_id, last_activity_at, password_verified_at, email_otp_verified_at)
    values(sid, observed, observed, observed) on conflict(session_id) do nothing;
  if not found then return false; end if;

  insert into x1_private.access_events(subject, event) values(subject, 'publishing_password_and_email_activated');
  return true;
end
$$;

create or replace function x1_private.can_set_publishing_password() returns boolean
language sql stable security definer set search_path = '' as $$
  select x1_private.publisher_may_activate(auth.uid()) and exists (
    select 1 from auth.sessions s join auth.users u on u.id = s.user_id
    where s.id = x1_private.live_session()
      and s.aal::text = 'aal1' and auth.jwt()->>'aal' = 'aal1'
      and s.factor_id is null and s.oauth_client_id is null
      and u.recovery_sent_at > statement_timestamp() - interval '15 minutes'
      and s.created_at >= u.recovery_sent_at
      and exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method = 'recovery')
      and not exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method is distinct from 'recovery')
  )
$$;

create or replace function x1_private.publishing() returns boolean
language sql stable security definer set search_path = '' as $$
  select x1_private.publisher_may_activate(auth.uid()) and exists (
    select 1 from x1_private.privileged_sessions p
    where p.session_id = x1_private.native_email_otp_session()
      and p.password_verified_at is not null and p.email_otp_verified_at is not null
      and p.last_activity_at > statement_timestamp() - interval '15 minutes'
      and exists (select 1 from x1_private.accounts where user_id = auth.uid() and role = 'administrator')
  )
$$;

create or replace function x1_private.touch_privileged_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  update x1_private.privileged_sessions set last_activity_at = statement_timestamp()
    where session_id = x1_private.native_email_otp_session() and x1_private.publishing()
      and last_activity_at > statement_timestamp() - interval '15 minutes';
  return found;
end
$$;

grant execute on function public.x1_begin_publishing_email(), public.x1_finish_publishing_email(uuid),
  public.x1_can_set_publishing_password(), x1_private.begin_publishing_email(),
  x1_private.finish_publishing_email(uuid), x1_private.can_set_publishing_password() to authenticated;
