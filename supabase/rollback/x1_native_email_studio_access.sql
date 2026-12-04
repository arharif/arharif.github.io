-- Restore the password-and-email gate. Reprovision administrator passwords first
-- if the old temporary credentials have since been revoked.
revoke execute on function public.x1_activate_publishing_email(), x1_private.activate_publishing_email() from authenticated;
update x1_private.privileged_sessions set last_activity_at = '-infinity' where email_otp_verified_at is not null;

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

grant execute on function public.x1_begin_publishing_email(), public.x1_finish_publishing_email(uuid),
  public.x1_can_set_publishing_password(), x1_private.begin_publishing_email(),
  x1_private.finish_publishing_email(uuid), x1_private.can_set_publishing_password() to authenticated;
