import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { identityMessage } from '@/lib/authClient';

export default function AccountPage() {
  const location = useLocation();
  const { session, isAdmin, logout, requestRecovery, loading } = useAuth();
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  async function sendReset() {
    if (!session?.user.email) return;
    try {
      await requestRecovery(session.user.email);
      setFailed(false);
      setStatus('Check your email for a password reset link. Open it in this browser.');
    } catch (error) {
      setFailed(true);
      setStatus(identityMessage(error, 'recovery'));
    }
  }
  return <section className="mx-auto max-w-xl py-16">
    <div className="owner-login glass rounded-2xl p-6">
      <h1 className="text-2xl font-semibold">Your X1 account</h1>
      {location.state?.accessDenied && <p role="status" className="mt-3">Publishing Studio requires administrator access.</p>}
      <dl className="my-5 grid gap-2"><dt className="text-muted">Email</dt><dd className="break-all">{session?.user.email}</dd>
        <dt className="text-muted">Access</dt><dd>{isAdmin ? 'Administrator' : 'Registered user'}</dd></dl>
      <nav aria-label="Account destinations" className="flex flex-wrap gap-4"><Link to="/x1-academic">X1 Academic</Link><Link to="/games">X1 Arcade</Link>{isAdmin && <Link to="/admin">Publishing Studio</Link>}</nav>
      <div className="mt-6 flex flex-wrap gap-4"><button type="button" disabled={loading} onClick={() => void sendReset()}>Reset password</button><button type="button" onClick={() => void logout()}>Sign out</button></div>
      {status && <p role={failed ? 'alert' : 'status'} className="mt-4">{status}</p>}
    </div>
  </section>;
}

export function RecoveryPage() {
  const { recovery, loading, updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [code, setCode] = useState('');
  const [visible, setVisible] = useState(false);
  const [requiresMfa, setRequiresMfa] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    if (password !== repeat) { setError('The two passwords don’t match.'); return; }
    setError('');
    try {
      await updatePassword(password, code);
      setPassword(''); setRepeat(''); setCode('');
    } catch (failure) {
      if ((failure as {code?: string}).code === 'insufficient_aal') setRequiresMfa(true);
      setError(identityMessage(failure, code ? 'mfa' : 'password'));
    }
  }
  return <section className="mx-auto max-w-md py-16"><div className="owner-login glass rounded-2xl p-6">
    <h1 className="text-2xl font-semibold">Choose a new password</h1>
    {recovery === 'waiting' && <p role="status">Checking your recovery link…</p>}
    {recovery === 'invalid' && <p role="alert">This link is invalid, has expired, or was opened in a different browser. Request a new link from sign-in.</p>}
    {recovery === 'complete' && <p role="status">Your password was updated. Sign in with your new password.</p>}
    {recovery === 'ready' && <form onSubmit={submit} aria-busy={loading}>
      <fieldset disabled={loading}>
        <label>New password<input type={visible ? 'text' : 'password'} minLength={12} maxLength={128} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
        <label>Confirm password<input type={visible ? 'text' : 'password'} minLength={12} maxLength={128} required autoComplete="new-password" value={repeat} onChange={e => setRepeat(e.target.value)} /></label>
        <button className="mt-2" type="button" onClick={() => setVisible(!visible)}>{visible ? 'Hide passwords' : 'Show passwords'}</button>
        {requiresMfa && <label>Authenticator code<input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} /></label>}
        <button className="owner-submit">{loading ? 'Updating…' : 'Update password'}</button>
      </fieldset>
      {error && <p role="alert" className="mt-3">{error}</p>}
      {requiresMfa && <p className="mt-3 text-sm">If you lost access to your verified authenticator, <Link className="underline" to="/submitting">contact X1 for identity-verified recovery</Link>.</p>}
    </form>}
    <Link className="mt-4 inline-block underline" to="/login" reloadDocument>Back to sign-in</Link>
  </div></section>;
}
