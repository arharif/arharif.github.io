# X1 identity operations

X1 uses Supabase password authentication and TOTP. Publishing requires a managed administrator role, a confirmed email identity in the two-slot private registry, a live password session and an approved TOTP factor. Publishing Studio, private drafts and the editorial upload boundary use the same database publishing predicate.

## Configuration and validation

1. Disable public sign-up for a publishing-only project. In Supabase Auth URL Configuration, set the Site URL to `https://arharif.github.io/` and allow `https://arharif.github.io/account/recovery/`. The Pages build includes a document at the recovery path. A PKCE recovery callback returned to the Site URL can also be routed to the recovery page when the same browser holds its recovery verifier.
2. Use an operational SMTP provider and a recovery template with Supabase’s confirmation URL. Confirm password recovery using a controlled registered account with a mailbox you own. Request a link at `/login`, open it in the same browser and change the password. Verify sign-in with the new password and check expiry of the used link.
3. Review Supabase Auth token expiry, password policy, recovery and MFA rate limits, log retention and security notifications. Verify that the email provider, login and verification requests honor production limits. Configure breached-password checks where supported by the project plan.
4. Sign in as the confirmed administrator at `/login` with the existing password. If prompted, scan the QR code in a trusted authenticator and enter the six-digit code directly in X1. Confirm Publishing Studio loads and a uniquely named test draft can be saved and remains absent from public views. For a newly authorized administrator, complete first-time enrollment before testing publication.
5. Provision a confirmed registered account through Supabase Authentication. Verify sign-in opens `/account` and visiting `/admin` returns the account page. Verify the test draft and private media are inaccessible to that account and to unauthenticated visitors.

## Assign or revoke access

Provision the second account through Supabase Auth’s invitation flow. The recipient verifies the mailbox and chooses a password. A trusted operator then runs the enrollment procedure against the email already configured in the private registry. With an existing verified factor, specify that factor explicitly after confirming ownership.

```sql
select x1_private.authorize_publishing_identity(:confirmed_email);

select x1_private.authorize_publishing_identity(:confirmed_email, :verified_factor_id);

select x1_private.set_access(:subject_id, 'registered', false);

select x1_private.set_access(:subject_id, 'registered', true);
```

Use parameters from the operator client. Restrict access to the project’s trusted operators. Supabase Auth also supports provider-level account bans and sign-out. Use those when deprovisioning should prevent provider login or revoke refresh tokens outside X1. Every registry change sets a minimum session creation time, so an older token cannot regain X1 access when a role changes. The application signs out the active session locally and requests global sign-out following successful password recovery.

The publishing window expires after 15 minutes without an accepted activity update, with an eight-hour upper limit from session creation. The database checks that the Supabase Auth session is still present and that the approved factor remains verified. The one-time initialization for the existing owner requires password and TOTP authentication, the original password verifier and a fresh TOTP session. Identity-verified operator approval is required when replacing a lost authenticator or resetting the pre-enrolment administrator’s password.

## Backup and recovery

Before applying a production migration, retain a private snapshot of X1 editorial tables, both bucket configurations, relevant functions and policies. The `20261203024449_x1_iam_preserve_legacy_policies.sql` migration retains the policy objects and replaces the legacy email predicates. It adds private registry and history tables and replaces authorization predicates. It does not update article content or bucket visibility. Retain protected audit history when rolling back. For the follow-up identity and media migration, coordinate a Pages rollback with `supabase/rollback/x1_publishing_identity_and_media.sql`. The rollback preserves the account role, MFA and editorial records. Reconfigure the two private identity slots before reapplying the migration. Review every legacy grant before restoring it and rerun the anonymous and registered-user isolation checks.

The legacy public `content-media` bucket is distinct from `x1-editorial`. Treat all legacy public objects as publicly retrievable and use `x1-editorial` for new drafts. The application enforces a document-level CSP. Hosting-controlled headers and HttpOnly application cookies require a hosting architecture that supports them. Auth token storage is tab-scoped. Only the one-time PKCE verifier is shared across tabs for email recovery.
