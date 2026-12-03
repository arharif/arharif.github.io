import { createClient } from '@supabase/supabase-js';
import { config } from './config';
import { safeStorage } from './storage';

export const authKey = 'x1-identity-v1';
export const recoveryPath = '/account/recovery/';
// The verifier must survive opening the link in another tab in the same browser.
const storageArea = (key: string) => key.endsWith('-code-verifier') ? 'local' : 'session';
const storage = {
  getItem: (key: string) => safeStorage.get(key, storageArea(key)),
  setItem: (key: string, value: string) => { safeStorage.set(key, value, storageArea(key)); },
  removeItem: (key: string) => { safeStorage.remove(key, storageArea(key)); },
};
export const identity = config.supabaseUrl && config.supabaseAnonKey
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { flowType: 'pkce', detectSessionInUrl: false, storage, storageKey: authKey },
      global: { fetch: (input, init) => fetch(input, {
        ...init,
        signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(12_000)]) : AbortSignal.timeout(12_000),
      }) },
    })
  : null;

export function identityMessage(error: unknown, operation: 'login' | 'email' | 'mfa' | 'recovery' | 'password') {
  const failure = error as { code?: string; status?: number; name?: string } | null;
  if (failure?.code === 'verification_delivery') return 'We could not send or check a verification code. Try again shortly.';
  if (failure?.code === 'verification_invalid') return 'That code is incorrect or has expired. Check your email or request a new code.';
  if (failure?.code === 'verification_session') return 'Verification could not continue. Sign in again or reset your password.';
  if (failure?.status === 429) return 'Too many attempts. Wait a moment and try again.';
  if (failure?.name === 'AuthRetryableFetchError' || failure?.status === 0 || failure?.name === 'TimeoutError' || failure?.name === 'SupabaseConnectionError') {
    return 'The sign-in service could not be reached. Check your connection and try again.';
  }
  if ((failure?.status ?? 0) >= 500) return 'The sign-in service is temporarily unavailable. Try again shortly.';
  switch (failure?.code) {
    case 'invalid_credentials':
    case 'email_not_confirmed':
    case 'user_banned': return 'Email or password is incorrect.';
    case 'x1_account_unavailable': return 'This account is currently unavailable.';
    case 'x1_access_expired': return 'Your session expired. Sign in again.';
    case 'mfa_challenge_expired': return 'That verification expired. Enter a fresh six-digit code.';
    case 'weak_password': return 'Choose a stronger password with at least 12 characters.';
    case 'same_password': return 'Choose a password you haven’t used for this account.';
    case 'insufficient_aal': return 'Verify with your existing authenticator before changing your password.';
    case 'otp_expired':
    case 'flow_state_expired':
    case 'flow_state_not_found': return 'This recovery link has expired. Request a new link.';
  }
  return operation === 'email' ? 'Verification could not be completed. Try again shortly.'
    : operation === 'mfa' ? 'Verification failed. Enter a fresh six-digit code from your authenticator.'
    : operation === 'password' ? 'Your password could not be updated. Try again or request a new link.'
    : operation === 'recovery' ? 'The recovery request could not be completed. Try again shortly.'
    : 'Sign-in could not be completed. Try again shortly.';
}
