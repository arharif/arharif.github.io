# X1 publishing access

Publishing Studio uses Supabase Auth email codes. The client requests a code with `signInWithOtp` and `shouldCreateUser: false` and submits it with `verifyOtp` using type `email`. Auth generates, delivers, rate limits and consumes the code. Email OTP is a single-factor AAL1 session, and access depends on control of the approved mailbox. [Supabase passwordless email authentication](https://supabase.com/docs/guides/auth/passwordless-login/auth-email)

The server requires a live native OTP session, a confirmed email identity in the private allowlist, and an active publishing role. The approved addresses are maintained by a trusted operator in `x1_private.publishing_identities`. The user's first successful verification can open Publishing Studio after that invited address is confirmed. Existing suspensions and role decisions take precedence. RLS and the editorial upload function use the same publishing authorization check. The Studio expires after 15 minutes of inactivity or eight hours since Auth sign-in.

## Hosted Auth configuration

1. In Authentication, keep email enabled, public sign-up disabled, automatic confirmation off, and anonymous sign-in disabled. Keep phone sign-in disabled for this email-only application. Keep the production Site URL set to `https://arharif.github.io/`.
2. Open Authentication → Email → Templates → **Magic Link**. Use subject **Your X1 sign-in code** and the checked-in [six-digit code template](../../supabase/templates/publishing-otp.html). Auth replaces `{{ .Token }}` with the code. Preserve a confirmation link in the **Invite user** template for initial mailbox confirmation. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
3. In the email provider settings, set OTP length to six and expiry to 300 seconds. Set a 60-second resend interval and review email-send and verification rate limits in Authentication. The Management API fields are `mailer_otp_length`, `mailer_otp_exp`, `smtp_max_frequency`, and `mailer_templates_magic_link_content`. [Supabase rate limits](https://supabase.com/docs/guides/auth/rate-limits) · [Auth configuration API](https://supabase.com/docs/reference/api/v1-update-auth-service-config)
4. Confirm receipt from the production sender. Supply custom SMTP credentials for a verified sender if Supabase's built-in service restricts delivery. Use the project dashboard or the authorized Management API to configure SMTP, keeping provider credentials out of source control and logs. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
5. A new approved address first accepts its Supabase invitation to verify the mailbox. Then each account opens `/login`, requests and enters a fresh code, and arrives in Publishing Studio. Check private draft isolation and public visibility after publication.

## Credential rotation and access changes

Use the Auth Admin API or dashboard to rotate a compromised password and remove obsolete authenticators. An Admin API password change revokes obsolete Auth sessions. Use the publisher registry and the Auth session creation cutoff to control X1 access immediately. Sign-out revokes this Studio session and signs out of Supabase Auth in the active tab.

A trusted operator can suspend an identity using `x1_private.set_access(subject_id, 'registered', true)` or remove its approved address from the private registry. Keep explicit suspension records rather than deleting them. Fresh OTP sign-ins never undo an existing role decision.

## Release and rollback

The native-OTP migration retires grants for the old custom issuer and expires every previous Studio session. The old Edge endpoint responds with HTTP 410. Editorial records, media and policy objects retain their existing shared publishing gate. The temporary credential maintenance transport was scoped to the approved identities and removed after the Auth Admin operation. Its migrations replay harmlessly in sequence without credential material.

Use `supabase/rollback/x1_native_email_otp_publishing.sql` for a coordinated authorization rollback. It retains the session cutoff and keeps the retired issuer closed pending an operator review. Auth credential rotation remains in effect. The Pages build retains the legacy recovery URL as a redirect to email sign-in.

The legacy public `content-media` bucket remains publicly retrievable. New draft media uses private `x1-editorial` storage and the shared authorization boundary. The Pages build enforces a document-level CSP and keeps its browser session credentials in the active tab.
