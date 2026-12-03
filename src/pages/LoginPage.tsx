import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { X1Mark } from '@/components/branding/X1Mark';
import { useAuth } from '@/hooks/useAuth';
import { identity, identityMessage } from '@/lib/authClient';

function qrImage(value?: string) {
  if (!value || value.length > 100_000) return undefined;
  const svg = value.replace(/^data:image\/svg\+xml(?:;utf-?8|;charset=utf-8)?,/i, '');
  if (svg.trimStart().startsWith('<svg')) return 'data:image/svg+xml,' + encodeURIComponent(svg);
  if (/^data:image\/svg\+xml(?:;utf-?8|;charset=utf-8)?,%3csvg/i.test(value)) return value;
  return undefined;
}

export default function LoginPage() {
  const auth = useAuth();
  const { pendingMfa, loading } = auth;
  const [mode, setMode] = useState<'login' | 'recovery'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const codeInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (pendingMfa) codeInput.current?.focus(); }, [pendingMfa]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading || !identity) return;
    setError('');
    setMessage('');
    try {
      if (mode === 'recovery') {
        await auth.requestRecovery(email.trim());
        setMessage('If the address is eligible, a password reset link will arrive by email. Open it in this browser.');
      } else if (pendingMfa) {
        await auth.verifyOtpCode(code);
        setCode('');
      } else {
        await auth.beginSecureLogin(email.trim(), password);
        setPassword('');
      }
    } catch (failure) {
      setError(identityMessage(failure, pendingMfa ? 'mfa' : mode));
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
  const qr = qrImage(pendingMfa?.qr);
  return <section className="mx-auto max-w-md py-16">
    <form className="owner-login glass rounded-2xl p-6" onSubmit={submit} aria-busy={loading}>
      <header className="flex items-center gap-3"><X1Mark/><h1 className="text-2xl font-semibold">{mode === 'recovery' ? 'Reset your password' : 'Sign in to X1 Publishing'}</h1></header>
      <fieldset disabled={loading || !identity}>
        {pendingMfa ? <>
          {pendingMfa.secret && <div className="my-4 space-y-3 text-sm">
            <p>Set up X1 Publishing in your authenticator app.</p>
            {qr && <img src={qr} alt="Scan with your authenticator app" width={160} height={160} className="rounded bg-white p-2" />}
            <details><summary>Enter a setup key manually</summary><code className="block break-all select-all">{pendingMfa.secret}</code></details>
          </div>}
          <label>One-time code<input ref={codeInput} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))}/></label>
          <p className="text-sm text-muted">Enter the six-digit code from your authenticator.</p>
        </> : <>
          <label>Email<input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
          {mode === 'login' && <>
            <label>Password<input type={visible ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
            <button type="button" className="mt-2 inline-flex items-center gap-2 text-sm" onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{visible ? 'Hide password' : 'Show password'}</button>
          </>}
        </>}
        <button className="owner-submit" disabled={pendingMfa ? code.length !== 6 : !email || (mode === 'login' && !password)}>
          {loading ? 'Please wait…' : pendingMfa ? 'Verify' : mode === 'recovery' ? 'Send reset link' : 'Continue'}
        </button>
      </fieldset>
      <div className="mt-4 text-sm">
        {pendingMfa ? <button type="button" disabled={loading} onClick={() => { void auth.logout(''); setCode(''); setError(''); }}>Back to sign-in</button>
          : <button type="button" className="underline" disabled={loading} onClick={() => changeMode(mode === 'login' ? 'recovery' : 'login')}>{mode === 'login' ? 'Forgot your password?' : 'Back to sign-in'}</button>}
      </div>
      {pendingMfa && <details className="mt-4 text-sm text-muted"><summary>Lost access to your authenticator?</summary><p>Restore your verified authenticator from a trusted backup. Replacement requires identity verification.</p><Link className="underline" to="/submitting">Request identity verification</Link></details>}
      {(message || auth.notice) && !error && <p role="status" className="mt-3 text-sm">{message || auth.notice}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      {!identity && <p className="mt-3 text-sm text-muted">Sign-in is temporarily unavailable. Try again later.</p>}
    </form>
  </section>;
}
