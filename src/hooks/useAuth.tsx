import { createContext, type PropsWithChildren, useContext, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { authKey, connectionFailed, identity, otpEntryWindow, otpResendDelay } from "@/lib/authClient";
import { safeStorage } from "@/lib/storage";
import { supabaseRest } from "@/lib/supabase";

type Access = { role: "registered" | "administrator" | "suspended" | "expired"; publishing: boolean };
type AuthView = { session: Session; administrator: boolean };
type Challenge = { email: string; resendAt: number; expiresAt: number };
const inactivity = 15 * 60_000;
const recheckInterval = 60_000;
const storedSession = (session: Session) => {
  try { return JSON.parse(safeStorage.get(authKey, "session") ?? "null")?.access_token === session.access_token; }
  catch { return false; }
};
const access = (session: Session) => supabaseRest<Access>("rpc/x1_account_access", { method: "POST", body: "{}" }, session.access_token);
const touch = (session: Session) => supabaseRest<boolean>("rpc/x1_touch_privileged_session", { method: "POST", body: "{}" }, session.access_token);
const denied = () => Object.assign(new Error("Publishing access denied."), { code: "x1_access_denied" });

interface AuthContext {
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  challenge: Challenge | null;
  notice: string;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (code: string) => Promise<void>;
  resetChallenge: () => void;
  logout: (message?: string) => Promise<void>;
}
const Context = createContext<AuthContext | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [view, setView] = useState<AuthView | null>(null);
  const [loading, setLoading] = useState(Boolean(identity));
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [notice, setNotice] = useState("");
  const active = useRef<AuthView | null>(null);
  const operation = useRef(false);
  const activity = useRef(Date.now());
  const lastTouch = useRef(0);
  const revision = useRef(0);

  function show(next: AuthView | null) {
    active.current = next;
    setView(next);
  }
  function clear(message: string) {
    ++revision.current;
    show(null);
    setChallenge(null);
    setNotice(message);
  }
  async function signOut(message: string, session = active.current?.session) {
    clear(message);
    if (session) {
      try {
        for (const key of Object.keys(sessionStorage)) {
          if (key.startsWith(`x1-editor:${session.user.id}:`)) safeStorage.remove(key, "session");
        }
      } catch { /* Session storage may be blocked. */ }
    }
    const revocation = session && supabaseRest<boolean>(
      "rpc/x1_revoke_privileged_session", { method: "POST", body: "{}" }, session.access_token,
    ).catch(() => false);
    const result = await identity?.auth.signOut({ scope: "local" });
    await revocation;
    if (result?.error) {
      safeStorage.remove(authKey, "session");
      if (message) setNotice(message + " The service could not confirm sign-out.");
    }
  }

  useEffect(() => {
    safeStorage.remove("x1-password-recovery", "session");
    safeStorage.remove(authKey + "-code-verifier", "both");
    if (!identity) return;
    let mounted = true;
    const hadSession = Boolean(safeStorage.get(authKey, "session"));
    const update = async (session: Session | null, initial: boolean) => {
      if (!mounted || operation.current) return;
      const observed = ++revision.current;
      try {
        if (!session) {
          if (initial && hadSession) clear("Your session ended. Sign in again to continue.");
          return;
        }
        const check = await access(session);
        if (!mounted || observed !== revision.current) return;
        if (check.role === "expired" || check.role === "suspended"
          || (check.role === "administrator" && !check.publishing)
          || (active.current?.administrator && !check.publishing)) {
          await signOut("Your session ended. Sign in again to continue.", session);
          return;
        }
        show({ session, administrator: check.publishing });
      } catch {
        if (mounted && observed === revision.current) await signOut("Your session could not be restored. Sign in again.", session ?? undefined);
      } finally {
        if (mounted && !operation.current) setLoading(false);
      }
    };
    const { data } = identity.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" || (event === "TOKEN_REFRESHED" && session && storedSession(session))) {
        window.setTimeout(() => void update(session, event === "INITIAL_SESSION"), 0);
      } else if (event === "SIGNED_OUT" && !operation.current && active.current) {
        // Another tab's logout leaves this tab's independently stored session intact.
        if (!safeStorage.get(authKey, "session")) clear("Your session ended. Sign in again to continue.");
      }
    });
    return () => { mounted = false; data.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!view) return;
    const check = async () => {
      const current = active.current;
      if (!current || operation.current) return;
      if (current.administrator && Date.now() - activity.current >= inactivity) {
        await signOut("Your publishing session expired after 15 minutes of inactivity.");
        return;
      }
      try {
        const result = await access(current.session);
        if (active.current?.session !== current.session) return;
        if (result.role === "expired" || result.role === "suspended" || current.administrator !== result.publishing) {
          await signOut("Your access changed. Sign in again to continue.");
        }
      } catch { /* The database remains the authority while connectivity is interrupted. */ }
    };
    const markActivity = (event: Event) => {
      const current = active.current;
      if (!event.isTrusted || !current?.administrator) return;
      if (Date.now() - activity.current >= inactivity) { void check(); return; }
      activity.current = Date.now();
      if (activity.current - lastTouch.current < recheckInterval) return;
      lastTouch.current = activity.current;
      void touch(current.session).then(ok => {
        if (!ok && active.current?.session === current.session) void signOut("Your publishing session ended. Sign in again.");
      }).catch(() => undefined);
    };
    const timer = window.setInterval(() => void check(), recheckInterval);
    const visible = () => { if (document.visibilityState === "visible") void check(); };
    window.addEventListener("pointerdown", markActivity);
    window.addEventListener("keydown", markActivity);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pointerdown", markActivity);
      window.removeEventListener("keydown", markActivity);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [Boolean(view)]);

  async function transaction(action: () => Promise<void>) {
    if (!identity || operation.current) return;
    operation.current = true;
    ++revision.current;
    setLoading(true);
    setNotice("");
    try { await action(); }
    finally { operation.current = false; setLoading(false); }
  }

  function sendCode(email: string) {
    return transaction(async () => {
      const address = email.trim().toLowerCase();
      if (challenge?.email === address && challenge.resendAt > Date.now()) return;
      const { error } = await identity!.auth.signInWithOtp({ email: address, options: { shouldCreateUser: false } });
      if (error && connectionFailed(error)) throw error;
      // Return the same result for ineligible, unknown and deliverable addresses.
      const now = Date.now();
      setChallenge({ email: address, resendAt: now + otpResendDelay, expiresAt: now + otpEntryWindow });
    });
  }

  function verifyCode(code: string) {
    return transaction(async () => {
      if (!challenge || challenge.expiresAt <= Date.now() || !/^\d{6}$/.test(code)) {
        throw new Error("Invalid code.");
      }
      const { data, error } = await identity!.auth.verifyOtp({ email: challenge.email, token: code, type: "email" });
      if (error || !data.session) throw error ?? denied();
      try {
        if (!(await touch(data.session)) || !(await access(data.session)).publishing) throw denied();
      } catch (error) {
        await signOut("", data.session);
        throw error;
      }
      activity.current = lastTouch.current = Date.now();
      setChallenge(null);
      show({ session: data.session, administrator: true });
    });
  }

  return <Context.Provider value={{
    session: view?.session ?? null, isAdmin: view?.administrator ?? false, loading, challenge, notice,
    sendCode, verifyCode, resetChallenge: () => { setChallenge(null); setNotice(""); },
    logout: (message = "You signed out.") => signOut(message),
  }}>{children}</Context.Provider>;
}

export function useAuth() {
  const context = useContext(Context);
  if (!context) throw new Error("Authentication context unavailable.");
  return context;
}
