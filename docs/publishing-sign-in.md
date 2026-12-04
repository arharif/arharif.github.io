# Publishing Studio sign-in

The Studio accepts the two confirmed email identities already approved in the private publishing registry. An administrator enters their email and password, then verifies the one-time code from Supabase. The database checks both native Auth sessions and grants access to the paired email session. Supabase issues AAL1 for this flow. Email verification depends on mailbox security and lacks the phishing resistance of a passkey.

For a password change, open the [publishing password setup page](https://arharif.github.io/account/recovery/) directly. Open the secure email link in the browser that requested it. After saving the password, sign in to receive the separate publishing code.

## Hosted Supabase

- Keep public sign-up disabled and the email provider enabled.
- In the email provider settings, set **OTP length** to `6` and **OTP expiry** to `300` seconds. The browser also accepts older code lengths during a hosted configuration change. The database accepts password challenges for five minutes and permits a new request after 60 seconds.
- Use the Magic Link template at [publishing-otp.html](../supabase/templates/publishing-otp.html) with the native `{{ .Token }}` field. The password recovery template uses the native `{{ .ConfirmationURL }}` link for PKCE.
- Keep the site URL at `https://arharif.github.io/` and allow `https://arharif.github.io/account/recovery/` as a redirect. Keep the project's transactional SMTP delivery configured.

## Release

Apply the paired authentication migration before the matching Pages release. The migration invalidates previous administrator sessions and preserves the account roster, articles, topics, collections and storage. Existing publishing and storage policies and the editorial upload function use the same shared authorization check.

The [emergency rollback](../supabase/rollback/x1_require_password_before_publishing_email.sql) closes publishing and revokes active Studio grants while keeping public articles online. Reapply the paired migration after resolving the issue. A site-only rollback to the older email-only login cannot activate Studio access.
