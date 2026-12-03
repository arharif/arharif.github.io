import { createContext, type PropsWithChildren, useContext, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { authKey, identity, recoveryPath } from '@/lib/authClient';
import { safeStorage } from '@/lib/storage';
import { supabaseRest, verifyPublishingEmail, type EmailVerification } from '@/lib/supabase';

type Challenge = {
  method: 'email' | 'authenticator';
  factorId?: string;
  startedAt: number;
  email?: { challenge: string; expiresAt: number };
  resendAt: number;
};
type Access = { role: 'registered' | 'administrator' | 'suspended' | 'expired'; publishing: boolean; factor_id?: string };
const localSession = (session: Session) => {
  try { return JSON.parse(safeStorage.get(authKey, 'session') ?? 'null')?.access_token === session.access_token; }
  catch { return false; }
};
type AuthView = { session: Session; administrator: boolean };
type Recovery = 'waiting' | 'invalid' | 'ready' | 'complete';
const inactivity = 15 * 60_000;
const recheckInterval = 60_000;
const recoveryKey = 'x1-password-recovery';
const recoveryPage = () => window.location.pathname.replace(/\/+$/, '') === recoveryPath.slice(0, -1);
let recoveryExchange: Promise<Session | null> | undefined;
function exchangeRecoveryCode() {
  if (!recoveryExchange) {
    const callback = new URL(window.location.href);
    const code = callback.searchParams.get('code');
    const flowId = callback.searchParams.get('sb_flow_id');
    window.history.replaceState(window.history.state, '', recoveryPath);
    recoveryExchange = code && identity
      ? identity.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined).then(({ data }) => {
          // The SDK signals the stored PKCE flow as recovery on the exchange.
          const result = data as typeof data & { redirectType?: string };
          return result.redirectType === 'recovery' ? result.session : null;
        }).catch(() => null)
      : Promise.resolve(null);
  }
  return recoveryExchange;
}
const access = (session: Session) => supabaseRest<Access>('rpc/x1_account_access', { method: 'POST', body: '{}' }, session.access_token);
const touch = (session: Session) => supabaseRest<boolean>('rpc/x1_touch_privileged_session', { method: 'POST', body: '{}' }, session.access_token);
const failure = (code: string) => Object.assign(new Error('Account verification failed.'), { code });
const valid = (check: Access) => {
  if (check.role === 'suspended') throw failure('x1_account_unavailable');
  if (check.role === 'expired') throw failure('x1_access_expired');
};

interface AuthContext {
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  pendingVerification: Challenge | null;
  notice: string;
  recovery: Recovery;
  beginSecureLogin: (email: string, password: string) => Promise<void>;
  verifyOtpCode: (code: string) => Promise<void>;
  resendCode: () => Promise<void>;
  chooseVerification: (method: Challenge['method']) => void;
  requestRecovery: (email: string) => Promise<void>;
  updatePassword: (password: string, code: string) => Promise<void>;
  logout: (message?: string) => Promise<void>;
}
const Context = createContext<AuthContext | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [view, setView] = useState<AuthView | null>(null);
  const [loading, setLoading] = useState(Boolean(identity));
  const [pending, setPending] = useState<Challenge | null>(null);
  const [notice, setNotice] = useState('');
  const [recovery, setRecovery] = useState<Recovery>('waiting');
  const active = useRef<AuthView | null>(null);
  const recoveryId = useRef<string | null>(null);
  const awaiting = useRef<Session | null>(null);
  const allowRecovery = useRef(recoveryPage());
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
    awaiting.current = null;
    setPending(null);
    setNotice(message);
  }
  async function logout(message = 'You signed out.') {
    const session = active.current?.session ?? awaiting.current;
    const userId = session?.user.id;
    clear(message);
    recoveryId.current = null;
    safeStorage.remove(recoveryKey, 'session');
    if (userId) {
      try {
        for (const key of Object.keys(sessionStorage)) {
          if (key.startsWith(`x1-editor:${userId}:`)) safeStorage.remove(key, 'session');
        }
      } catch { /* Private browser mode may block storage. */ }
    }
    const revocation = session && supabaseRest<boolean>('rpc/x1_revoke_privileged_session',
      {method:'POST',body:'{}'}, session.access_token).catch(() => false);
    const result = await identity?.auth.signOut({ scope: 'local' });
    await revocation;
    if (result?.error) {
      // signOut preserves local credentials when its network request fails.
      safeStorage.remove(authKey, 'session');
      setNotice(`${message} The sign-in service could not confirm remote sign-out.`);
    }
  }

  useEffect(() => {
    safeStorage.remove('x1-auth-session', 'both');
    safeStorage.remove('x1-auth-mfa-pending', 'both');
    if (!identity) { setRecovery('invalid'); return; }
    let mounted = true;
    const hadSession = Boolean(safeStorage.get(authKey, 'session'));
    const update = async (session: Session | null, initial: boolean) => {
      if (!mounted || operation.current) return;
      const observed = ++revision.current;
      try {
        if (allowRecovery.current || safeStorage.get(recoveryKey, 'session')) return;
        if (awaiting.current && session?.user.id === awaiting.current.user.id) {
          awaiting.current = session;
          return;
        }
        if (!session) {
          if (initial && hadSession) clear('Your session could not be restored. Sign in again.');
          return;
        }
        const check = await access(session);
        if (!mounted || observed !== revision.current) return;
        valid(check);
        if (check.role === 'administrator' && !check.publishing) {
          await logout('Your publishing session ended. Sign in and verify your email.');
          return;
        }
        if (active.current?.administrator && check.role !== 'administrator') {
          await logout('Your access changed. Sign in again.');
          return;
        }
        show({ session, administrator: check.publishing });
      } catch {
        if (mounted && observed === revision.current) await logout('Your session could not be restored. Sign in again.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    const { data } = identity.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || (event === 'TOKEN_REFRESHED' && session && localSession(session))) {
        window.setTimeout(() => void update(session, event === 'INITIAL_SESSION'), 0);
      } else if (event === 'SIGNED_OUT' && !operation.current && !safeStorage.get(authKey, 'session')) {
        if (active.current || awaiting.current) clear('Your session ended. Sign in again.');
      }
    });
    if (allowRecovery.current) {
      void exchangeRecoveryCode().then(session => {
        if (!mounted) return;
        safeStorage.set(recoveryKey, 'pending', 'session');
        if (session) {
          recoveryId.current = session.user.id;
          show(null);
          setRecovery('ready');
        } else setRecovery('invalid');
        setLoading(false);
      });
    }
    return () => { mounted = false; data.subscription.unsubscribe(); };
  }, []);

  const verificationStarted = pending?.startedAt;
  useEffect(() => {
    if (!verificationStarted) return;
    const timeout = window.setTimeout(() => void logout('Your verification session expired. Sign in again.'),
      Math.max(0, verificationStarted + 30 * 60_000 - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [verificationStarted]);

  useEffect(() => {
    if (!view) return;
    const check = async () => {
      const current = active.current;
      if (!current || operation.current) return;
      if (current.administrator && Date.now() - activity.current >= inactivity) {
        await logout('Your publishing session expired after 15 minutes of inactivity.');
        return;
      }
      try {
        const result = await access(current.session);
        if (active.current?.session !== current.session) return;
        valid(result);
        if (current.administrator !== result.publishing || (result.role === 'administrator' && !result.publishing)) {
          await logout('Your access changed. Sign in again.');
        }
      } catch (error) {
        if (active.current?.session === current.session && ['x1_account_unavailable', 'x1_access_expired'].includes((error as {code?: string}).code ?? '')) {
          await logout('Your session ended. Sign in again.');
        }
      }
    };
    const markActivity = (event: Event) => {
      const current = active.current;
      if (!event.isTrusted || !current?.administrator) return;
      if (Date.now() - activity.current >= inactivity) { void check(); return; }
      activity.current = Date.now();
      if (activity.current - lastTouch.current < recheckInterval) return;
      lastTouch.current = activity.current;
      void touch(current.session).then((ok) => {
        if (!ok && active.current?.session === current.session) void logout('Your publishing session ended. Sign in again.');
      }).catch(() => undefined);
    };
    const timer = window.setInterval(() => void check(), recheckInterval);
    const visible = () => { if (document.visibilityState === 'visible') void check(); };
    window.addEventListener('pointerdown', markActivity);
    window.addEventListener('keydown', markActivity);
    document.addEventListener('visibilitychange', visible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [Boolean(view)]);

  async function transaction(action: () => Promise<void>) {
    if (!identity || operation.current) return;
    operation.current = true;
    ++revision.current;
    setLoading(true);
    setNotice('');
    try { await action(); }
    finally { operation.current = false; setLoading(false); }
  }
  async function sendCode(session: Session, current: Challenge) {
    const started = Date.now();
    const result = await verifyPublishingEmail<EmailVerification>({ action: 'send' }, session.access_token);
    if (!result.challenge || !Number.isFinite(result.expiresIn) || !Number.isFinite(result.resendAfter)) {
      throw failure('verification_delivery');
    }
    setPending({ ...current, email: { challenge: result.challenge, expiresAt: started + result.expiresIn * 1000 },
      resendAt: Date.now() + result.resendAfter * 1000 });
  }

  function beginSecureLogin(email: string, password: string) {
    return transaction(async () => {
      safeStorage.remove(recoveryKey, 'session');
      recoveryId.current = null;
      allowRecovery.current = false;
      const auth = identity!.auth;
      const { data, error } = await auth.signInWithPassword({ email, password });
      if (error || !data.session) throw error ?? failure('x1_access_expired');
      let check: Access;
      try {
        check = await access(data.session);
        valid(check);
      } catch (error) {
        await auth.signOut({ scope: 'local' });
        throw error;
      }
      if (check.role === 'registered') { show({ session: data.session, administrator: false }); return; }
      awaiting.current = data.session;
      const next: Challenge = { method: 'email', factorId: check.factor_id, startedAt: Date.now(), resendAt: 0 };
      try {
        await sendCode(data.session, next);
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === 'verification_session' && !next.factorId) await logout('');
        else setPending({ ...next, resendAt: code === 'verification_rate' ? Date.now() + 60_000 : 0 });
        throw error;
      }
    });
  }

  function chooseVerification(method: Challenge['method']) {
    if (operation.current) return;
    setPending(current => current && (method === 'email' || current.factorId) ? { ...current, method } : current);
  }

  function resendCode() {
    return transaction(async () => {
      if (!pending || !awaiting.current || pending.resendAt > Date.now()) return;
      try {
        await sendCode(awaiting.current, pending);
      } catch (error) {
        if ((error as { code?: string }).code === 'verification_rate') {
          setPending({ ...pending, resendAt: Date.now() + 60_000 });
        }
        throw error;
      }
    });
  }

  function verifyOtpCode(code: string) {
    return transaction(async () => {
      if (!pending || !awaiting.current || !/^\d{6}$/.test(code)) return;
      let session = awaiting.current;
      if (pending.method === 'email') {
        if (!pending.email || pending.email.expiresAt <= Date.now()) throw failure('verification_invalid');
        const result = await verifyPublishingEmail<{ verified: boolean }>({
          action: 'verify', challenge: pending.email.challenge, code,
        }, session.access_token);
        if (!result.verified) throw failure('verification_invalid');
      } else {
        if (!pending.factorId) throw failure('verification_invalid');
        const auth = identity!.auth;
        const result = await auth.mfa.challengeAndVerify({ factorId: pending.factorId, code });
        if (result.error) throw result.error;
        const { data, error } = await auth.getSession();
        if (error || !data.session) throw error ?? failure('x1_access_expired');
        session = data.session;
        if (!await touch(session)) throw failure('verification_session');
      }
      if (!(await access(session)).publishing) {
        await logout('');
        throw failure('verification_session');
      }
      activity.current = lastTouch.current = Date.now();
      awaiting.current = null;
      setPending(null);
      show({ session, administrator: true });
    });
  }
  function requestRecovery(email: string) {
    return transaction(async () => {
      // The public response is uniform, including provider errors affecting only real accounts.
      await identity!.auth.resetPasswordForEmail(email, { redirectTo: new URL(recoveryPath, window.location.origin).href });
    });
  }
  function updatePassword(password: string, code: string) {
    return transaction(async () => {
      const auth = identity!.auth;
      const { data } = await auth.getSession();
      if (!data.session || recoveryId.current !== data.session.user.id) throw failure('otp_expired');
      const check = await access(data.session);
      valid(check);
      if (check.role === 'administrator' && check.factor_id) {
        const factors = await auth.mfa.listFactors();
        if (factors.error) throw factors.error;
        const factor = check.factor_id ? factors.data.totp.find(item => item.id === check.factor_id) : null;
        if (!factor || !/^\d{6}$/.test(code)) throw failure('insufficient_aal');
        const verification = await auth.mfa.challengeAndVerify({ factorId: factor.id, code });
        if (verification.error) throw verification.error;
      }
      const { error } = await auth.updateUser({ password });
      if (error) throw error;
      await auth.signOut({ scope: 'global' });
      safeStorage.remove(authKey, 'session');
      safeStorage.remove(recoveryKey, 'session');
      recoveryId.current = null;
      setRecovery('complete');
    });
  }
  return <Context.Provider value={{ session: view?.session ?? null, isAdmin: view?.administrator ?? false,
    loading, pendingVerification: pending, notice, recovery, beginSecureLogin, verifyOtpCode, resendCode, chooseVerification, requestRecovery, updatePassword, logout }}>
    {children}
  </Context.Provider>;
}

export function useAuth() {
  const context = useContext(Context);
  if (!context) throw new Error('Authentication context unavailable.');
  return context;
}
