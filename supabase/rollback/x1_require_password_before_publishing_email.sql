-- Emergency rollback closes Publishing Studio without changing editorial data or
-- restoring email-only access. Reapply the paired migration to reopen it.
revoke execute on function public.x1_begin_publishing_email(),
  public.x1_finish_publishing_email(uuid), public.x1_activate_publishing_email(),
  x1_private.begin_publishing_email(), x1_private.finish_publishing_email(uuid),
  x1_private.activate_publishing_email() from authenticated;

update x1_private.accounts
set minimum_session_at = greatest(minimum_session_at, statement_timestamp())
where role = 'administrator';

update x1_private.publishing_password_proofs
set consumed_at = statement_timestamp() where consumed_at is null;
