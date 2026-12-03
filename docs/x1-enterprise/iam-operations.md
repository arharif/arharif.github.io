# X1 publishing access

Publishing Studio requires a confirmed Supabase email identity, a managed role in the two-slot private registry, and a live password session. The default second step sends a six-digit code to the verified address on the server. An administrator with a separately approved TOTP factor can choose that factor at sign-in.

Email verification is an X1 application control. Supabase continues to report the password session at AAL1. The mailbox acts as the second trust boundary. Mailbox compromise, password reuse, forwarding, phishing and provider access can compromise this control. Email verification provides neither native Supabase AAL2 nor phishing resistance. NIST excludes email from out-of-band authentication at its authenticator assurance levels. Use an explicitly approved authenticator for stronger assurance and consider phishing-resistant authenticators for deployments with higher assurance requirements. [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html#out-of-band-authenticators)

## Configure delivery

1. Verify a sender domain with Resend and create a sending-only API key restricted to that domain. Add `X1_MAIL_RESEND_KEY`, `X1_MAIL_FROM` and `X1_EMAIL_CODE_PEPPER` to the hosted project’s Edge Function secrets. Use a sender such as `X1 Publishing <publishing@your-domain>` and a fresh 32-byte random secret encoded as 64 hexadecimal characters for the pepper. `openssl rand -hex 32` can generate a pepper locally. Keep all values out of the repository, logs and chat. The function returns a generic delivery failure if configuration is incomplete. [Resend sender domains](https://resend.com/docs/dashboard/domains/introduction) · [Supabase Edge Function secrets](https://supabase.com/docs/guides/functions/secrets)
2. Configure and test custom SMTP in Supabase Auth for recovery and invitations. Supabase Auth sends those messages independently of the Edge Function. Use the confirmation URL in the recovery template. Set the Site URL to `https://arharif.github.io/` and authorize `https://arharif.github.io/account/recovery/`. The PKCE recovery link must open in the browser that requested it. Keep public signup disabled. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
3. Complete a password sign-in from `/login` with an approved test mailbox. Check mail receipt, email delivery time, single-use verification, Studio access, and rejection of a saved draft by a regular account. Check production Auth limits for password attempts and recovery, plus provider delivery quotas. The Edge Function enforces a 60-second send interval, four sends per 30 minutes, five guesses per code, and ten guesses per 15 minutes across new sessions and resends.

The Edge Function generates codes using Web Crypto. The database stores a purpose-specific HMAC for five minutes and binds it to the Auth user, session and challenge. The service records delivery acceptance before a code can verify. A transaction consumes a matching code and opens an X1 publishing session. The Data API, RLS and the editorial upload function use the same authorization predicate. Publishing expires after 15 minutes without activity or after eight hours from password sign-in. Changing the password, suspending the role, or requesting sign-out invalidates access. Rotating the pepper invalidates pending codes.

## Provisioning, recovery and credential rotation

Invite an authorized account from Supabase Authentication when custom SMTP is active. The recipient confirms the mailbox and sets a password. Then grant the managed role using the private procedure below. The procedure only accepts a confirmed identity whose email matches the preconfigured private registry. It accepts an optional already verified TOTP factor after out-of-band operator approval. Neither route offers in-browser authenticator enrollment.

```sql
select x1_private.authorize_publishing_identity(:confirmed_email);

select x1_private.authorize_publishing_identity(:confirmed_email, :verified_factor_id);

select x1_private.require_publishing_rotation(:affected_email);

select x1_private.set_access(:subject_id, 'registered', true);
```

Use bound parameters from a trusted operator client. The rotation procedure invalidates X1 publishing sessions and removes factor approval, and the current password cannot open a new publishing challenge. Reset the password through the verified email recovery flow. Remove the compromised factor in Supabase Authentication and revoke Auth sessions for the affected user through the authorized provider administration interface. Confirm a fresh password and email-code sign-in after rotation. The application requests global Supabase sign-out after recovery.

## Release and rollback

The earlier IAM and media migrations preserve existing editorial files, collection links and public articles. Back up editorial records and private storage according to the project’s retention policy. This migration only changes the private access system and its shared guard. Use `supabase/rollback/x1_publishing_email_verification.sql` to remove the email capability. It retains credential revocations and requires any native fallback factor to be explicitly approved. Keep database and client versions coordinated during rollback.

The legacy public `content-media` bucket is distinct from private `x1-editorial`. Treat historical public objects as publicly retrievable. The Pages build enforces a document-level CSP and stores session credentials per tab. The PKCE recovery verifier survives a new tab in the same browser.
