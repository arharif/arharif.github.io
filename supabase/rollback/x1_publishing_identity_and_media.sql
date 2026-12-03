-- Restore the previous IAM behavior only during a coordinated rollback.
-- This preserves publication data, managed account roles and MFA factors.
begin;
drop policy if exists x1_editorial_delete_guard on storage.objects;
drop policy if exists x1_editorial_owner_delete on storage.objects;
drop function if exists public.x1_can_remove_editorial_image(text);
drop policy if exists x1_collection_in_use on public.collections;
drop trigger if exists x1_sync_collection_links on public.content;
drop function if exists x1_private.sync_collection_links();
drop function if exists public.x1_revoke_privileged_session();
drop function if exists x1_private.revoke_current_session();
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
$$;
drop function if exists x1_private.authorize_publishing_identity(text, uuid);
drop function if exists x1_private.eligible_publisher(uuid);
drop table if exists x1_private.publishing_identities;
commit;
