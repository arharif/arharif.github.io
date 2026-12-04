# X1 publishing access

1. Open [X1 sign-in](https://arharif.github.io/login/) and enter your approved publishing email.
2. Select **Send code**. Enter the code from your latest email and select **Verify and sign in**. The form accepts the provider's six- to ten-digit code.
3. Publishing Studio opens after the database validates the account and the email session.

## Authorization

The client uses native Supabase `signInWithOtp` with automatic user creation disabled and `verifyOtp` with the email type. Supabase sends and consumes codes and enforces request and verification limits. The application checks the provider's email issuance timestamp and requires activation within five minutes. The two mailboxes in the private allowlist need confirmed email identities and eligible, unsuspended accounts. The publishing check verifies the live Auth session, its native OTP authentication method, the privilege grant, the eight-hour absolute limit, and the 15-minute inactivity limit. The same database check protects editorial rows, draft media, and uploads. Logout revokes the current publishing grant and signs out of its tab-local Auth session.

Mail access is the only factor in this flow. A mailbox compromise or a phished current code can result in administrator access. Supabase issues AAL1 sessions. The password method, phone identities, expired sessions and unauthorised mailboxes fail the publishing check.

## Hosted operations

- Keep email enabled and public sign-up disabled. Configure `https://arharif.github.io/` as the project Site URL.
- Use the **Magic Link** [code template](../../supabase/templates/publishing-otp.html), which renders `{{ .Token }}`. Supabase manages provider delivery, native code expiration, replay protection and rate limits. Keep provider expiry and cooldown aligned with the five-minute X1 activation window and one-minute resend delay. [Supabase email OTP documentation](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- Review deployment and Supabase Auth logs without capturing codes or bearer tokens. Test mailbox receipt by signing in with each approved identity. Disable a publisher with `x1_private.set_access(subject_id, 'registered', true)` when access must be withdrawn.
- Apply the [Studio access migration](../../supabase/migrations/20261204095429_x1_native_email_studio_access.sql) with the corresponding application release. The migration keeps historical access records, denies old credential pairs and requires a fresh code. The [rollback](../../supabase/rollback/x1_native_email_studio_access.sql) restores the previous publishing requirements after reviewing credentials and the matching application version.
