-- X1 publishing authorization. Supabase Auth still owns credential verification.
create schema x1_private;
revoke all on schema x1_private from public, anon, authenticated;
grant usage on schema x1_private to anon, authenticated;

create table x1_private.accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('registered', 'administrator')),
  suspended boolean not null default false,
  minimum_session_at timestamptz not null default '-infinity',
  approved_factor uuid references auth.mfa_factors(id) on delete set null,
  bootstrap_verifier bytea,
  check (role = 'administrator' or (approved_factor is null and bootstrap_verifier is null)),
  check (approved_factor is null or bootstrap_verifier is null)
);
create index x1_accounts_approved_factor on x1_private.accounts(approved_factor) where approved_factor is not null;

create table x1_private.privileged_sessions (
  session_id uuid primary key references auth.sessions(id) on delete cascade,
  last_activity_at timestamptz not null
);
create table x1_private.access_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default statement_timestamp(),
  subject uuid not null,
  event text not null,
  operator name not null default session_user
);
alter table x1_private.accounts enable row level security;
alter table x1_private.privileged_sessions enable row level security;
alter table x1_private.access_events enable row level security;
revoke all on all tables in schema x1_private from public, anon, authenticated, service_role;

-- Transfer only the verified pre-existing operator. No email or identity literal
-- is used for ongoing authorization. The bootstrap verifier is removed on first
-- activation and fails closed if the password was changed before MFA setup.
do $$
declare matched integer;
begin
  insert into x1_private.accounts (user_id, role, approved_factor, bootstrap_verifier)
  select u.id, 'administrator', f.id,
    case when f.id is null then sha256(convert_to(u.encrypted_password, 'UTF8')) end
  from auth.users u
  left join lateral (
    select id from auth.mfa_factors where user_id = u.id and factor_type::text = 'totp'
      and status::text = 'verified' order by created_at, id limit 1
  ) f on true
  where lower(u.email) = 'x731072000@gmail.com'
    and u.email_confirmed_at is not null and u.encrypted_password is not null;
  get diagnostics matched = row_count;
  if matched <> 1 then raise exception 'X1 administrator migration preflight failed'; end if;
end $$;

create function x1_private.live_session() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.id from auth.sessions s
  join auth.users u on u.id = s.user_id
  left join x1_private.accounts a on a.user_id = s.user_id
  where s.id = nullif(auth.jwt()->>'session_id', '')::uuid and s.user_id = auth.uid()
    and u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false)
    and (u.banned_until is null or u.banned_until <= statement_timestamp())
    and (s.not_after is null or s.not_after > statement_timestamp())
    and s.created_at >= coalesce(a.minimum_session_at, '-infinity'::timestamptz)
    and not coalesce(a.suspended, false)
$$;

create function x1_private.publishing() returns boolean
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

create function x1_private.account_access() returns jsonb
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

create function x1_private.touch_privileged_session() returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  current_session uuid := x1_private.live_session();
  chosen_factor uuid;
  verified_at timestamptz;
  observed_at timestamptz := statement_timestamp();
  grant_row x1_private.accounts%rowtype;
begin
  if current_session is null or auth.jwt()->>'aal' is distinct from 'aal2' then return false; end if;
  select * into grant_row from x1_private.accounts where user_id = auth.uid() and role = 'administrator' and not suspended for update;
  if not found then return false; end if;
  select s.factor_id, mfa.updated_at into chosen_factor, verified_at
    from auth.sessions s
    join auth.mfa_factors f on f.id = s.factor_id and f.user_id = s.user_id
    join auth.mfa_amr_claims mfa on mfa.session_id = s.id and mfa.authentication_method = 'totp'
    where s.id = current_session and s.aal::text = 'aal2'
      and s.created_at > observed_at - interval '8 hours'
      and f.status::text = 'verified' and f.factor_type::text = 'totp'
      and exists (select 1 from auth.mfa_amr_claims credential where credential.session_id = s.id and credential.authentication_method = 'password');
  if not found then return false; end if;
  if grant_row.approved_factor is null then
    if verified_at <= observed_at - interval '5 minutes' or grant_row.bootstrap_verifier is null
      or not exists (select 1 from auth.users u where u.id = grant_row.user_id
        and sha256(convert_to(u.encrypted_password, 'UTF8')) = grant_row.bootstrap_verifier) then return false;
    end if;
    update x1_private.accounts set approved_factor = chosen_factor, bootstrap_verifier = null where user_id = grant_row.user_id;
    insert into x1_private.access_events (subject, event) values (grant_row.user_id, 'bootstrap_factor_approved');
  elsif grant_row.approved_factor <> chosen_factor then return false;
  end if;
  if exists (select 1 from x1_private.privileged_sessions where session_id = current_session) then
    update x1_private.privileged_sessions set last_activity_at = observed_at
      where session_id = current_session and last_activity_at > observed_at - interval '15 minutes';
    return found;
  end if;
  if verified_at <= observed_at - interval '5 minutes' then return false; end if;
  insert into x1_private.privileged_sessions (session_id, last_activity_at) values (current_session, observed_at);
  insert into x1_private.access_events (subject, event) values (grant_row.user_id, 'privileged_session_started');
  return true;
end $$;

-- Execute through a trusted database operator. Every access change invalidates
-- existing X1 sessions immediately through a database-side creation cutoff.
create function x1_private.set_access(subject_id uuid, requested_role text, suspend boolean, factor_id uuid default null)
returns void language plpgsql set search_path = '' as $$
  begin
    if requested_role not in ('registered', 'administrator') or suspend is null then
      raise exception 'Invalid X1 access assignment';
    end if;
    if (requested_role = 'administrator' and not suspend and factor_id is null)
      or (factor_id is not null and (requested_role <> 'administrator' or not exists (
        select 1 from auth.mfa_factors where id = factor_id and user_id = subject_id
          and status::text = 'verified' and factor_type::text = 'totp'
      ))) then raise exception 'An approved verified authenticator is required'; end if;
    insert into x1_private.accounts (user_id, role, suspended, approved_factor, minimum_session_at)
      values (subject_id, requested_role, suspend, factor_id, statement_timestamp())
    on conflict (user_id) do update set role = excluded.role, suspended = excluded.suspended,
      approved_factor = excluded.approved_factor, bootstrap_verifier = null, minimum_session_at = excluded.minimum_session_at;
    insert into x1_private.access_events (subject, event)
      values (subject_id, case when suspend then 'suspended' else 'access_set_' || requested_role end);
  end
$$;

revoke all on all functions in schema x1_private from public, anon, authenticated, service_role;
grant execute on function x1_private.publishing(), x1_private.account_access() to anon, authenticated;
grant execute on function x1_private.touch_privileged_session() to authenticated;

create function public.x1_account_access() returns jsonb
language sql stable security invoker set search_path = '' as $$ select x1_private.account_access() $$;
create function public.x1_touch_privileged_session() returns boolean
language sql volatile security invoker set search_path = '' as $$ select x1_private.touch_privileged_session() $$;
create or replace function public.is_x1_owner() returns boolean
language sql stable security invoker set search_path = '' as $$
  select x1_private.account_access()->>'role' = 'administrator'
$$;
create or replace function public.can_publish_x1() returns boolean
language sql stable security invoker set search_path = '' as $$ select x1_private.publishing() $$;
revoke all on function public.x1_account_access(), public.x1_touch_privileged_session() from public, anon, authenticated;
grant execute on function public.x1_account_access(), public.x1_touch_privileged_session() to authenticated;

-- Replace legacy email grants while preserving their policy objects.
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname, cmd from pg_policies
    where ((schemaname = 'public' and tablename in ('topics', 'content', 'tags', 'collections', 'content_tags', 'content_collections', 'academic_resources'))
           or (schemaname = 'storage' and tablename = 'objects'))
      and concat(qual, with_check) ilike '%x731072000@gmail.com%'
  loop
    case p.cmd
      when 'INSERT' then execute format('alter policy %I on %I.%I with check ((select public.can_publish_x1()) and bucket_id = %L)', p.policyname, p.schemaname, p.tablename, 'content-media');
      when 'DELETE' then execute format('alter policy %I on %I.%I using ((select public.can_publish_x1()) and bucket_id = %L)', p.policyname, p.schemaname, p.tablename, 'content-media');
      when 'UPDATE' then execute format('alter policy %I on %I.%I using ((select public.can_publish_x1()) and bucket_id = %L) with check ((select public.can_publish_x1()) and bucket_id = %L)', p.policyname, p.schemaname, p.tablename, 'content-media', 'content-media');
      when 'ALL' then execute format('alter policy %I on %I.%I using ((select public.can_publish_x1())) with check ((select public.can_publish_x1()))', p.policyname, p.schemaname, p.tablename);
      else raise exception 'Unexpected legacy policy command';
    end case;
  end loop;
end $$;
