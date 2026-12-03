import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { X1Mark } from '@/components/branding/X1Mark';
import { useAuth } from '@/hooks/useAuth';
import { identity, identityMessage } from '@/lib/authClient';

export default function LoginPage() {
  const auth = useAuth();
  const { pendingVerification: pending, loading } = auth;
  const [mode, setMode] = useState<'login' | 'recovery'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now);
  const codeInput = useRef<HTMLInputElement>(null);
  const emailMode = pending?.method === 'email';
  const resendSeconds = Math.max(0, Math.ceil(((pending?.resendAt ?? 0) - now) / 1000));
  const currentCode = Boolean(pending?.email && pending.email.expiresAt > now);
  useEffect(() => {
    if (!pending) return;
    setNow(Date.now());
    const countdown = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(countdown);
  }, [pending]);
  useEffect(() => {
    if (pending && !loading && (!emailMode || currentCode)) codeInput.current?.focus();
  }, [Boolean(pending), loading, currentCode, emailMode]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading || !identity) return;
    setError('');
    setMessage('');
    try {
      if (mode === 'recovery') {
        await auth.requestRecovery(email.trim());
        setMessage('If the address is eligible, a password reset link will arrive by email. Open it in this browser.');
      } else if (pending) {
        await auth.verifyOtpCode(code);
        setCode('');
      } else {
        const supplied = password;
        setPassword('');
        setVisible(false);
        await auth.beginSecureLogin(email.trim(), supplied);
      }
    } catch (failure) {
      setError(identityMessage(failure, pending ? (emailMode ? 'email' : 'mfa') : mode));
    }
  }
  async function resend() {
    setError('');
    setMessage('');
    setCode('');
    try {
      await auth.resendCode();
      setMessage('A new verification code was sent.');
    } catch (failure) {
      setError(identityMessage(failure, 'email'));
    }
  }
  function changeMode(next: 'login' | 'recovery') {
    setMode(next);
    setError('');
    setMessage('');
    setPassword('');
    setVisible(false);
  }
  if (auth.session) return <Navigate to={auth.isAdmin ? '/admin' : '/account'} replace />;
  return <section className="mx-auto max-w-md py-16">
    <form className="owner-login glass rounded-2xl p-6" onSubmit={submit} aria-busy={loading}>
      <header className="flex items-center gap-3"><X1Mark/><h1 className="text-2xl font-semibold">{
        pending ? emailMode ? 'Verify your email' : 'Verify your authenticator' : mode === 'recovery' ? 'Reset your password' : 'Sign in to X1 Publishing'
      }</h1></header>
      <fieldset disabled={loading || !identity}>
        {pending ? <>
          {(!emailMode || currentCode) && <label>One-time code<input ref={codeInput} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))}/></label>}
          <p className="my-3 text-sm text-muted">{emailMode
            ? currentCode ? 'Enter the six-digit code sent to your verified email. It expires in five minutes.'
              : pending.email ? 'Your code expired. Request a new code to continue.' : 'Request a six-digit verification code by email.'
            : 'Enter the six-digit code from your approved authenticator.'}</p>
        </> : <>
          <label>Email<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
          {mode === 'login' && <>
            <label>Password<input type={visible ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
            <button type="button" className="mt-2 inline-flex items-center gap-2 text-sm" onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{visible ? 'Hide password' : 'Show password'}</button>
          </>}
        </>}
        {(!pending || !emailMode || currentCode) && <button className="owner-submit" disabled={pending ? code.length !== 6 : !email || (mode === 'login' && !password)}>
          {loading ? 'Please wait…' : pending ? 'Verify' : mode === 'recovery' ? 'Send reset link' : 'Continue'}
        </button>}
      </fieldset>
      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        {pending ? <>
          {emailMode && <button type="button" className="underline disabled:no-underline" disabled={loading || resendSeconds > 0} onClick={() => void resend()}>
            {resendSeconds ? `Send another code in ${resendSeconds}s` : 'Send another code'}
          </button>}
          {pending.factorId && <button type="button" className="underline" disabled={loading} onClick={() => {
            setCode(''); setError(''); setMessage(''); auth.chooseVerification(emailMode ? 'authenticator' : 'email');
          }}>{emailMode ? 'Use approved authenticator' : 'Use email verification'}</button>}
          <button type="button" disabled={loading} onClick={() => { void auth.logout(''); setCode(''); setError(''); setMessage(''); }}>Back to sign-in</button>
        </> : <button type="button" className="underline" disabled={loading} onClick={() => changeMode(mode === 'login' ? 'recovery' : 'login')}>{mode === 'login' ? 'Forgot your password?' : 'Back to sign-in'}</button>}
      </div>
      {(message || auth.notice) && !error && <p role="status" className="mt-3 text-sm">{message || auth.notice}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      {!identity && <p className="mt-3 text-sm text-muted">Sign-in is temporarily unavailable. Try again later.</p>}
    </form>
  </section>;
}
