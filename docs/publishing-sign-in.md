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

## Missing code diagnostic

Record only the UTC time shown under “Didn't receive a code?” and whether the inbox screen appeared. That screen means the password challenge was issued and the email request returned without an error. It cannot confirm mailbox delivery. A reload keeps an unexpired challenge but discards the in-memory password session. Requesting a replacement after a reload requires a fresh sign-in.

1. In the authorised project, correlate the time with Auth events for the password grant and the OTP request. If the latter is absent, check the password grant, publishing eligibility, challenge cooldown and browser connectivity before investigating SMTP.
2. For a refusal, examine the provider response and the project's rate limits. For an accepted request, check the transactional mail log for rejection, suppression, bounce or delivery. Check recipient quarantine. Verify the active Magic Link template renders a numeric code. The repository template alone does not change the hosted configuration.
3. Use a single approved, owner-controlled session to verify receipt, newest-code verification, Studio access and logout. Keep password proof, code, cookies, addresses and raw logs out of issues and screenshots. Never enable public registration to test delivery.

[Supabase SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp) · [Email OTP configuration](https://supabase.com/docs/guides/auth/auth-email-passwordless)
