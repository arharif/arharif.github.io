import { createClient } from "@supabase/supabase-js";
import { config } from "./config";
import { safeStorage } from "./storage";

export const authKey = "x1-identity-v1";
const storage = {
  getItem: (key: string) => safeStorage.get(key, "session"),
  setItem: (key: string, value: string) => { safeStorage.set(key, value, "session"); },
  removeItem: (key: string) => { safeStorage.remove(key, "session"); },
};

export const identity = config.supabaseUrl && config.supabaseAnonKey
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { detectSessionInUrl: false, storage, storageKey: authKey },
      global: { fetch: (input, init) => fetch(input, {
        ...init,
        signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(12_000)]) : AbortSignal.timeout(12_000),
      }) },
    })
  : null;

export const otpResendDelay = 60_000;
export const otpEntryWindow = 5 * 60_000;

export function connectionFailed(error: unknown) {
  const failure = error as { status?: number; name?: string } | null;
  return failure?.status === 0 || ["TimeoutError", "AbortError", "SupabaseConnectionError"].includes(failure?.name ?? "");
}

export function identityMessage(error: unknown) {
  const failure = error as { code?: string; status?: number } | null;
  if (connectionFailed(error)) return "The sign-in service could not be reached. Check your connection and try again.";
  if (failure?.status === 429) return "Too many attempts. Wait a minute and try again.";
  if (failure?.code === "x1_access_denied") return "This sign-in could not open Publishing Studio. Request a new code or use an approved email address.";
  if ((failure?.status ?? 0) >= 500) return "Sign-in is temporarily unavailable. Try again shortly.";
  return "This code is incorrect or has expired. Check the latest email or request a new code.";
}
