# X1 publishing access

Publishing Studio uses an email address and a Supabase Auth password, then an email verification code. The same private role check protects articles, drafts, and editorial media. Password and email verification produce native Supabase AAL1 sessions. X1 checks and binds both sessions before granting publishing access.

## Sign in and set your password

1. Open [X1 sign-in](https://arharif.github.io/login), enter your publishing email and password, and select **Continue**.
2. Enter the code from your newest email. The form accepts six to ten digits and uses the configured provider's exact code. The hosted project has sent eight-digit codes.
3. If you need a password, select **Set or reset password**. Open the emailed setup link in the same browser. If your recovery email contains a code, enter it on the recovery page. Choose a password of at least 12 characters, then sign in.
4. New approved mailboxes can prove ownership and set their first password through this recovery flow. Publishing is available after the separate password and code sign-in.

## Hosted configuration

- Keep Supabase email enabled, public signup disabled, and anonymous access to authenticated publishing disabled. The project's Site URL is `https://arharif.github.io/`. Allow the recovery callback at `https://arharif.github.io/account/recovery`. If Auth returns to the Site URL, the browser routes an active PKCE recovery request to the recovery page.
- The **Magic Link** template renders `{{ .Token }}`. The **Reset Password** template may keep its native confirmation link. The supplied [code template](../../supabase/templates/publishing-otp.html) works across supported code lengths. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
- Keep Supabase mail and verification rate limits enabled. X1 pairs a code sent after password verification with a one-use proof good for five minutes. Supabase manages delivery, replay prevention, and provider rate limits. [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)

## Authorization and operations

The private allowlist and explicit account status control eligibility. A fresh password session can issue a short-lived proof. A separate native email-code session for the same approved user consumes the proof and receives a tab-local publishing session. An email session alone cannot access Studio, including when used to recover a password. The database checks inactivity, absolute expiration, suspension and revocation on protected requests.

Use the Auth Admin API or dashboard to rotate a compromised password. An admin password change revokes obsolete Auth sessions and pending tokens. A trusted operator can suspend an identity using `x1_private.set_access(subject_id, 'registered', true)` or remove its approved address from the private registry. The previous custom issuer stays retired.

The Pages build and the password-plus-email migration are released together. The migration invalidates previous publishing grants. If an application rollback is necessary, keep protected publishing closed pending a reviewed backend rollback. Published articles and existing media remain available through the existing public policies.
