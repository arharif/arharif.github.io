import { createContext, type PropsWithChildren, useContext, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { authKey, identity, isEmailCode, otpEntryWindow, otpResendDelay, passwordIdentity } from "@/lib/authClient";
import { safeStorage } from "@/lib/storage";
import { supabaseRest } from "@/lib/supabase";

type Access = { role: "registered" | "administrator" | "suspended" | "expired"; publishing: boolean };
type AuthView = { session: Session; administrator: boolean };
type Challenge = { email: string; resendAt: number; expiresAt: number };
type EmailChallenge = Challenge & { proof: string };
const challengeKey = "x1-publishing-password-email-v2";

function readEmailChallenge(): EmailChallenge | null {
  try {
    const saved = JSON.parse(safeStorage.get(challengeKey, "session") ?? "null");
    if (saved && typeof saved.email === "string" && typeof saved.proof === "string"
      && Number.isFinite(saved.resendAt) && Number.isFinite(saved.expiresAt)
      && saved.expiresAt > Date.now() && saved.expiresAt <= Date.now() + otpEntryWindow) return saved;
  } catch { /* A damaged entry can be discarded safely. */ }
  safeStorage.remove(challengeKey, "session");
  return null;
}
const flowError = (code: string) => Object.assign(new Error("Publishing sign-in failed."), { code });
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
  beginLogin: (email: string, password: string) => Promise<void>;
  canResend: boolean;
  resendCode: () => Promise<void>;
  verifyCode: (code: string) => Promise<void>;
  resetChallenge: () => void;
  logout: (message?: string) => Promise<void>;
}
const Context = createContext<AuthContext | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [view, setView] = useState<AuthView | null>(null);
  const [loading, setLoading] = useState(Boolean(identity));
  const [challenge, setChallenge] = useState<EmailChallenge | null>(readEmailChallenge);
  const [notice, setNotice] = useState("");
  const active = useRef<AuthView | null>(null);
  const operation = useRef(false);
  const activity = useRef(Date.now());
  const lastTouch = useRef(0);
  const revision = useRef(0);
  const passwordSession = useRef<Session | null>(null);

  async function releasePasswordSession() {
    passwordSession.current = null;
    safeStorage.remove(challengeKey, "session");
    await passwordIdentity?.auth.signOut({ scope: "local" });
  }

  function show(next: AuthView | null) {
    active.current = next;
    setView(next);
  }
  function clear(message: string) {
    ++revision.current;
    show(null);
    safeStorage.remove(challengeKey, "session");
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
    const result = await identity?.auth.signOut({ scope: "local" }).catch(() => ({ error: true }));
    const revoked = await revocation;
    if (result?.error || revoked === false) {
      safeStorage.remove(authKey, "session");
      if (message) setNotice(message + " The service could not confirm sign-out.");
    }
  }

  useEffect(() => {
    safeStorage.remove("x1-publishing-email-challenge", "session");
    safeStorage.remove("x1-publishing-native-code-v1", "session");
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
        show({ session, administrator: check.role === "administrator" && check.publishing });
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

  async function requestEmailCode(session: Session) {
    const started = Date.now();
    const proof = await supabaseRest<string | null>(
      "rpc/x1_begin_publishing_email", { method: "POST", body: "{}" }, session.access_token,
    );
    if (!proof || !session.user.email) throw flowError("x1_proof_unavailable");
    const email = session.user.email;
    const { error } = await identity!.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) throw error.status === 429 || error.status === 0 ? error : flowError("x1_code_delivery");
    const now = Date.now();
    passwordSession.current = session;
    const next = { email, proof, resendAt: now + otpResendDelay, expiresAt: started + otpEntryWindow };
    safeStorage.set(challengeKey, JSON.stringify(next), "session");
    setChallenge(next);
  }

  function beginLogin(email: string, password: string) {
    return transaction(async () => {
      if (!passwordIdentity) return;
      const { data, error } = await passwordIdentity.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error || !data.session) {
        if (error && (error.status === 429 || error.status === 0 || (error.status ?? 0) >= 500)) throw error;
        throw flowError("x1_password_invalid");
      }
      try { await requestEmailCode(data.session); }
      catch (failure) {
        await releasePasswordSession().catch(() => undefined);
        throw failure;
      }
    });
  }

  function resendCode() {
    return transaction(async () => {
      if (!challenge || challenge.resendAt > Date.now()) return;
      if (!passwordSession.current) {
        clear("Enter your password again to request a fresh code.");
        return;
      }
      try {
        await requestEmailCode(passwordSession.current);
      } catch (error) {
        // A send can fail after the database has already replaced the proof.
        const restart = (error as {code?: string}).code === "x1_proof_unavailable";
        clear(restart ? "Enter your password again to request a fresh code." : "");
        await releasePasswordSession().catch(() => undefined);
        if (!restart) throw error;
      }
    });
  }

  function verifyCode(code: string) {
    return transaction(async () => {
      const passwordProof = challenge?.proof;
      if (!challenge || !passwordProof || challenge.expiresAt <= Date.now() || !isEmailCode(code)) {
        throw new Error("Invalid code.");
      }
      const { data, error } = await identity!.auth.verifyOtp({ email: challenge.email, token: code, type: "email" });
      if (error || !data.session) throw error ?? denied();
      try {
        if (data.session.user.email?.toLowerCase() !== challenge.email.toLowerCase() ||
          (passwordSession.current && passwordSession.current.user.id !== data.session.user.id)) throw denied();
        const verified = await supabaseRest<boolean>(
          "rpc/x1_finish_publishing_email",
          { method: "POST", body: JSON.stringify({ password_proof: passwordProof }) },
          data.session.access_token,
        );
        if (verified !== true) throw denied();
        const grant = await access(data.session);
        if (grant.role !== "administrator" || grant.publishing !== true) throw denied();
      } catch (error) {
        await signOut("", data.session);
        throw error;
      } finally {
        await releasePasswordSession().catch(() => undefined);
      }
      activity.current = lastTouch.current = Date.now();
      setChallenge(null);
      show({ session: data.session, administrator: true });
    });
  }

  return <Context.Provider value={{
    session: view?.session ?? null, isAdmin: view?.administrator ?? false, loading, challenge, notice,
    canResend: Boolean(passwordSession.current), beginLogin, resendCode, verifyCode, resetChallenge: () => {
      void transaction(async () => {
        setChallenge(null);
        await releasePasswordSession().catch(() => undefined);
      });
    },
    logout: (message = "You signed out.") => signOut(message),
  }}>{children}</Context.Provider>;
}

export function useAuth() {
  const context = useContext(Context);
  if (!context) throw new Error("Authentication context unavailable.");
  return context;
}
