-- Password plus email is application assurance. Supabase retains its native AAL.
alter table x1_private.accounts add column blocked_password bytea;
update x1_private.accounts set bootstrap_verifier = null where bootstrap_verifier is not null;

create table x1_private.email_challenges (
  user_id uuid primary key references auth.users(id) on delete cascade,
  session_id uuid references auth.sessions(id) on delete set null,
  challenge_id uuid,
  digest bytea,
  expires_at timestamptz,
  delivered boolean not null default false,
  attempts smallint not null default 0,
  last_sent_at timestamptz not null default '-infinity',
  send_window timestamptz not null default '-infinity',
  sends smallint not null default 0,
  attempt_window timestamptz not null default '-infinity',
  total_attempts smallint not null default 0
);
create table x1_private.email_sessions (
  session_id uuid primary key references auth.sessions(id) on delete cascade,
  verified_at timestamptz,
  last_activity_at timestamptz not null
);
alter table x1_private.email_challenges enable row level security;
alter table x1_private.email_sessions enable row level security;
revoke all on x1_private.email_challenges, x1_private.email_sessions from public, anon, authenticated, service_role;

create function x1_private.password_update_cutoff() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update x1_private.accounts set minimum_session_at = greatest(minimum_session_at, clock_timestamp())
    where user_id = new.id and role = 'administrator';
  return new;
end
$$;
revoke all on function x1_private.password_update_cutoff() from public, anon, authenticated, service_role;
create trigger x1_publishing_credential_changed after update of encrypted_password on auth.users
for each row when (old.encrypted_password is distinct from new.encrypted_password)
execute function x1_private.password_update_cutoff();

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

-- Operator-only response. Invalidates all prior publishing sessions and the approved
-- factor. The current password cannot start email verification after this operation.
create function x1_private.require_publishing_rotation(address text) returns boolean
language plpgsql set search_path = '' as $$
declare subject uuid;
begin
  update x1_private.accounts a set minimum_session_at = clock_timestamp(),
    approved_factor = null, bootstrap_verifier = null,
    blocked_password = sha256(convert_to(u.encrypted_password, 'UTF8'))
  from auth.users u join x1_private.publishing_identities i on i.email = lower(u.email)
  where a.user_id = u.id and i.email = lower(btrim(address)) and a.role = 'administrator'
  returning a.user_id into subject;
  if not found then return false; end if;
  update x1_private.email_challenges set digest = null, delivered = false where user_id = subject;
  insert into x1_private.access_events(subject,event) values(subject,'publishing_rotation_required');
  return true;
end
$$;
revoke all on function x1_private.require_publishing_rotation(text) from public, anon, authenticated, service_role;

create function x1_private.publishing_password_allowed(subject uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from x1_private.accounts a join auth.users u on u.id = a.user_id
    where a.user_id = subject and a.role = 'administrator' and not a.suspended
      and a.blocked_password is distinct from sha256(convert_to(u.encrypted_password, 'UTF8'))
  )
$$;
revoke all on function x1_private.publishing_password_allowed(uuid) from public, anon, authenticated, service_role;

create function x1_private.email_publishing(current_session uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from x1_private.email_sessions e join auth.sessions s on s.id = e.session_id
    where e.session_id = current_session and e.verified_at is not null
      and e.last_activity_at > statement_timestamp() - interval '15 minutes'
      and s.created_at > statement_timestamp() - interval '8 hours'
  )
$$;
revoke all on function x1_private.email_publishing(uuid) from public, anon, authenticated, service_role;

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

-- Called only by the mailbox delivery service, using a server-held credential.
-- Per-account row locks serialize resend, verification, logout and role changes.
create function x1_private.email_step(
  operation text, subject uuid, auth_session uuid, challenge uuid, mac text
) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  now_at timestamptz := clock_timestamp();
  mailbox text;
  pending x1_private.email_challenges%rowtype;
  candidate bytea;
  difference integer := 0;
begin
  perform 1 from x1_private.accounts where user_id = subject and role = 'administrator' for update;
  if not found or not x1_private.eligible_publisher(subject) or not x1_private.publishing_password_allowed(subject) then
    return '{"status":"denied"}';
  end if;
  select lower(u.email) into mailbox
    from auth.sessions s join auth.users u on u.id = s.user_id
    join x1_private.accounts a on a.user_id = u.id
    where s.id = auth_session and s.user_id = subject and s.created_at >= a.minimum_session_at
      and s.created_at > now_at - interval '30 minutes' and (s.not_after is null or s.not_after > now_at)
      and exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method = 'password')
      and not exists (select 1 from auth.mfa_amr_claims m where m.session_id = s.id and m.authentication_method = 'recovery')
      and not exists (select 1 from x1_private.email_sessions e where e.session_id = s.id)
      and not exists (select 1 from x1_private.privileged_sessions p where p.session_id = s.id);
  if not found then return '{"status":"denied"}'; end if;

  insert into x1_private.email_challenges(user_id) values(subject) on conflict do nothing;
  select * into pending from x1_private.email_challenges where user_id = subject;
  if operation = 'reserve' then
    if pending.last_sent_at > now_at - interval '60 seconds'
      or (pending.send_window > now_at - interval '30 minutes' and pending.sends >= 4) then
      return '{"status":"rate"}';
    end if;
    if challenge is null or mac is null or mac !~ '^[0-9a-f]{64}$' then return '{"status":"invalid"}'; end if;
    update x1_private.email_challenges set session_id = auth_session, challenge_id = challenge, digest = decode(mac,'hex'),
      expires_at = now_at + interval '5 minutes', delivered = false, attempts = 0, last_sent_at = now_at,
      sends = case when send_window <= now_at - interval '30 minutes' then 1 else sends + 1 end,
      send_window = case when send_window <= now_at - interval '30 minutes' then now_at else send_window end
      where user_id = subject;
    return jsonb_build_object('status','reserved','mailbox',mailbox);
  end if;

  if pending.session_id is distinct from auth_session or pending.challenge_id is distinct from challenge
    or pending.digest is null or pending.expires_at <= now_at then return '{"status":"invalid"}'; end if;
  if operation = 'delivered' then
    update x1_private.email_challenges set delivered = true where user_id = subject;
    return '{"status":"delivered"}';
  elsif operation = 'cancel' then
    update x1_private.email_challenges set delivered = false, digest = null where user_id = subject;
    return '{"status":"cancelled"}';
  elsif operation <> 'verify' or not pending.delivered or mac is null or mac !~ '^[0-9a-f]{64}$' then
    return '{"status":"invalid"}';
  end if;

  if pending.attempts >= 5 or (pending.attempt_window > now_at - interval '15 minutes' and pending.total_attempts >= 10) then
    return '{"status":"rate"}';
  end if;
  update x1_private.email_challenges set attempts = attempts + 1,
    total_attempts = case when attempt_window <= now_at - interval '15 minutes' then 1 else total_attempts + 1 end,
    attempt_window = case when attempt_window <= now_at - interval '15 minutes' then now_at else attempt_window end
    where user_id = subject;
  candidate := decode(mac, 'hex');
  for position in 0..31 loop
    difference := difference | (get_byte(pending.digest, position) # get_byte(candidate, position));
  end loop;
  if difference <> 0 then return '{"status":"invalid"}'; end if;

  update x1_private.email_challenges set delivered = false, digest = null where user_id = subject;
  insert into x1_private.email_sessions values(auth_session, now_at, now_at);
  insert into x1_private.access_events(subject,event) values(subject,'publishing_email_verified');
  return '{"status":"verified"}';
end
$$;
revoke all on function x1_private.email_step(text, uuid, uuid, uuid, text) from public, anon, authenticated, service_role;
grant usage on schema x1_private to service_role;
grant execute on function x1_private.email_step(text, uuid, uuid, uuid, text) to service_role;

create function public.x1_publishing_email_step(
  operation text, subject uuid, auth_session uuid, challenge uuid, mac text default null
) returns jsonb language sql volatile security invoker set search_path = '' as $$
  select x1_private.email_step(operation,subject,auth_session,challenge,mac)
$$;
revoke all on function public.x1_publishing_email_step(text, uuid, uuid, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.x1_publishing_email_step(text, uuid, uuid, uuid, text) to service_role;
