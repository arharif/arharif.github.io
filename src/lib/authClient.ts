import { createClient } from "@supabase/supabase-js";
import { config } from "./config";
import { safeStorage } from "./storage";

export const authKey = "x1-identity-v1";
const storage = {
  getItem: (key: string) => safeStorage.get(key, "session"),
  setItem: (key: string, value: string) => { safeStorage.set(key, value, "session"); },
  removeItem: (key: string) => { safeStorage.remove(key, "session"); },
};

const network: typeof fetch = (input, init) => fetch(input, {
  ...init,
  signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(12_000)]) : AbortSignal.timeout(12_000),
});
const makeIdentity = (auth: NonNullable<Parameters<typeof createClient>[2]>["auth"]) =>
  config.supabaseUrl && config.supabaseAnonKey
    ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { detectSessionInUrl: false, ...auth },
        global: { fetch: network },
      })
    : null;

export const identity = makeIdentity({ storage, storageKey: authKey });
export const passwordIdentity = makeIdentity({
  persistSession: false, autoRefreshToken: false, storageKey: "x1-password-proof-v1",
});

const recoveryStorageMode = (key: string) => key.endsWith("-code-verifier") ? "local" : "session";
export const recoveryIdentity = makeIdentity({
  flowType: "pkce", autoRefreshToken: false, storageKey: "x1-publishing-password-recovery-v2",
  storage: {
    getItem: key => safeStorage.get(key, recoveryStorageMode(key)),
    setItem: (key, value) => { safeStorage.set(key, value, recoveryStorageMode(key)); },
    removeItem: key => { safeStorage.remove(key, recoveryStorageMode(key)); },
  },
});

export const otpResendDelay = 60_000;
export const otpEntryWindow = 5 * 60_000;
export const isEmailCode = (value: string) => /^\d{6,10}$/.test(value);

export function connectionFailed(error: unknown) {
  const failure = error as { status?: number; name?: string } | null;
  return failure?.status === 0 || ["TimeoutError", "AbortError", "SupabaseConnectionError"].includes(failure?.name ?? "");
}

export function identityMessage(error: unknown) {
  const failure = error as { code?: string; status?: number } | null;
  if (connectionFailed(error)) return "The sign-in service could not be reached. Check your connection and try again.";
  if (failure?.status === 429) return "Too many attempts. Wait a minute and try again.";
  if (failure?.code === "x1_password_invalid" || failure?.code === "x1_proof_unavailable") return "Unable to start verification. Check your email and password. If you recently requested a code, wait one minute before retrying.";
  if (failure?.code === "x1_code_delivery") return "The code could not be sent. Give it a minute and try signing in again.";
  if (failure?.code === "x1_access_denied") return "This sign-in could not open Publishing Studio. Start again with your email and password.";
  if (error instanceof Error && error.name === "SupabaseRequestError") return "Publishing verification is unavailable. Restart sign-in in a minute.";
  if ((failure?.status ?? 0) >= 500) return "Sign-in is temporarily unavailable. Try again shortly.";
  return "This code is incorrect or has expired. Check the latest email or request a new code.";
}
