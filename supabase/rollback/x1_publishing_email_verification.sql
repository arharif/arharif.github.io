-- Preserve role cutoffs, explicit factor approval and access history.
begin;

create or replace function x1_private.publishing() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal' = 'aal2', false) and exists (
    select 1 from x1_private.privileged_sessions p
    join auth.sessions s on s.id = p.session_id
    join x1_private.accounts a on a.user_id = s.user_id and a.approved_factor = s.factor_id
    join auth.mfa_factors f on f.id = a.approved_factor and f.user_id = a.user_id
    where p.session_id = x1_private.live_session() and a.role = 'administrator'
      and f.factor_type::text = 'totp' and f.status::text = 'verified'
      and s.aal::text = 'aal2' and s.created_at > statement_timestamp() - interval '8 hours'
      and p.last_activity_at > statement_timestamp() - interval '15 minutes'
  )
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
  if not found then return false; end if;
  current_session := x1_private.live_session();
  if current_session is null then return false; end if;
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
begin
  if auth.uid() is null then return false; end if;
  update x1_private.privileged_sessions
    set last_activity_at = '-infinity'
    where session_id = x1_private.live_session()
      and last_activity_at > '-infinity';
  return found;
end
$$;
create or replace function x1_private.authorize_publishing_identity(address text, approved_totp uuid default null)
returns boolean language plpgsql set search_path = '' as $$
declare subject uuid;
begin
  select u.id into subject from auth.users u
    where lower(u.email) = lower(btrim(address)) and x1_private.eligible_publisher(u.id);
  if not found then return false; end if;
  if approved_totp is null or exists (select 1 from x1_private.accounts where user_id = subject and suspended) then
    raise exception 'Review account status and explicitly approve a verified authenticator';
  end if;
  perform x1_private.set_access(subject, 'administrator', false, approved_totp);
  return true;
end
$$;

drop function public.x1_publishing_email_step(text, uuid, uuid, uuid, text);
drop function x1_private.email_step(text, uuid, uuid, uuid, text);
drop function x1_private.email_publishing(uuid);
drop function x1_private.require_publishing_rotation(text);
drop function x1_private.publishing_password_allowed(uuid);
drop trigger x1_publishing_credential_changed on auth.users;
drop function x1_private.password_update_cutoff();
drop table x1_private.email_sessions, x1_private.email_challenges;
alter table x1_private.accounts drop column blocked_password;
revoke usage on schema x1_private from service_role;

commit;
