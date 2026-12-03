import { createVerificationHandler } from './handler.ts';

Deno.serve(createVerificationHandler({
  url: Deno.env.get('SUPABASE_URL') ?? '',
  publishableKey: Deno.env.get('SUPABASE_ANON_KEY') ?? '',
  serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  mailKey: Deno.env.get('X1_MAIL_RESEND_KEY') ?? '',
  from: Deno.env.get('X1_MAIL_FROM') ?? '',
  pepper: Deno.env.get('X1_EMAIL_CODE_PEPPER') ?? '',
  origin: Deno.env.get('X1_EMAIL_ORIGIN') ?? '',
}));
