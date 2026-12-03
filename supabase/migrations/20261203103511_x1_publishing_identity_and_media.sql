-- Private operator-managed identities. Production addresses are configured
-- through the database operator after the migration.
create table x1_private.publishing_identities (
  slot smallint primary key check (slot between 1 and 2),
  email text not null unique check (email = lower(btrim(email)) and length(email) between 3 and 254)
);
alter table x1_private.publishing_identities enable row level security;
revoke all on x1_private.publishing_identities from public, anon, authenticated, service_role;

create function x1_private.eligible_publisher(subject uuid) returns boolean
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
revoke all on function x1_private.eligible_publisher(uuid) from public, anon, authenticated, service_role;

create or replace function x1_private.live_session() returns uuid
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
    and (a.role is distinct from 'administrator' or x1_private.eligible_publisher(s.user_id))
$$;

-- This function can be called only by a trusted database operator. Initial
-- enrollment requires an existing password plus a freshly verified TOTP.
-- Require explicit approval of a factor when an account already has one.
create function x1_private.authorize_publishing_identity(address text, approved_totp uuid default null)
returns boolean language plpgsql set search_path = '' as $$
declare
  subject auth.users%rowtype;
  existing x1_private.accounts%rowtype;
begin
  select u.* into subject
    from auth.users u where lower(u.email) = lower(btrim(address))
      and x1_private.eligible_publisher(u.id)
    for update;
  if not found then return false; end if;

  select * into existing from x1_private.accounts where user_id = subject.id for update;
  if existing.suspended then raise exception 'Reactivate the suspended account through the access review'; end if;
  if existing.role = 'administrator' and existing.approved_factor is not null and approved_totp is null then
    return true;
  end if;
  if approved_totp is null and exists (
    select 1 from auth.mfa_factors f where f.user_id = subject.id and f.status::text = 'verified'
  ) then raise exception 'Explicit factor approval is required'; end if;

  if approved_totp is not null then
    perform x1_private.set_access(subject.id, 'administrator', false, approved_totp);
  else
    insert into x1_private.accounts(user_id,role,bootstrap_verifier,minimum_session_at)
      values(subject.id,'administrator',sha256(convert_to(subject.encrypted_password,'UTF8')),statement_timestamp())
      on conflict(user_id) do update set role = excluded.role, approved_factor = null,
        bootstrap_verifier = excluded.bootstrap_verifier, minimum_session_at = excluded.minimum_session_at;
    insert into x1_private.access_events(subject,event) values(subject.id,'first_totp_enrollment_authorized');
  end if;
  return true;
end
$$;
revoke all on function x1_private.authorize_publishing_identity(text, uuid) from public, anon, authenticated, service_role;

create function x1_private.revoke_current_session() returns boolean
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
revoke all on function x1_private.revoke_current_session() from public, anon, authenticated, service_role;
grant execute on function x1_private.revoke_current_session() to authenticated;

create function public.x1_revoke_privileged_session() returns boolean
language sql volatile security invoker set search_path = '' as $$ select x1_private.revoke_current_session() $$;
revoke all on function public.x1_revoke_privileged_session() from public, anon, authenticated, service_role;
grant execute on function public.x1_revoke_privileged_session() to authenticated;

-- Keep both established collection representations coherent when Studio saves
-- assignments. Legacy references remain in the original array until edited.
create function x1_private.sync_collection_links() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.content_collections
    where content_id = new.id and not (collection_id::text = any(coalesce(new.collection_ids,array[]::text[])));
  insert into public.content_collections(content_id,collection_id)
    select new.id,c.id from public.collections c where c.id::text = any(coalesce(new.collection_ids,array[]::text[]))
    on conflict do nothing;
  return new;
end
$$;
revoke all on function x1_private.sync_collection_links() from public, anon, authenticated, service_role;
create trigger x1_sync_collection_links after insert or update of collection_ids on public.content
for each row execute function x1_private.sync_collection_links();

create policy x1_collection_in_use on public.collections as restrictive for delete to authenticated
using (
  not exists (select 1 from public.content_collections l where l.collection_id = collections.id)
  and not exists (select 1 from public.content a where collections.id::text = any(a.collection_ids))
);

create function public.x1_can_remove_editorial_image(object_name text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select (select public.can_publish_x1()) and object_name ~ '^[a-f0-9-]{36}\.(jpg|png|gif|webp)$'
    and not exists (
      select 1 from public.content c
      where strpos(concat_ws(' ',c.cover_image_url,c.og_image_url,c.body), '/storage/v1/object/x1-editorial/' || object_name) > 0
    )
    and not exists (
      select 1 from public.topics t where strpos(t.cover_image_url, '/storage/v1/object/x1-editorial/' || object_name) > 0
    )
    and not exists (
      select 1 from public.collections c where strpos(c.cover_image_url, '/storage/v1/object/x1-editorial/' || object_name) > 0
    )
$$;
revoke all on function public.x1_can_remove_editorial_image(text) from public, anon, authenticated, service_role;
grant execute on function public.x1_can_remove_editorial_image(text) to authenticated;

create policy x1_editorial_owner_delete on storage.objects for delete to authenticated
using (bucket_id = 'x1-editorial' and public.x1_can_remove_editorial_image(name));
create policy x1_editorial_delete_guard on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'x1-editorial' or public.x1_can_remove_editorial_image(name));
