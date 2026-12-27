import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";
import { X1Mark } from "@/components/branding/X1Mark";
import { useAuth } from "@/hooks/useAuth";
import { identity, identityMessage, isEmailCode, otpEntryWindow } from "@/lib/authClient";

export default function LoginPage() {
  const auth = useAuth();
  const { state } = useLocation();
  const { challenge, loading } = auth;
  const [email, setEmail] = useState<string>(typeof state?.email === "string" ? state.email : "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const emailInput = useRef<HTMLInputElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const resendIn = Math.max(0, Math.ceil(((challenge?.resendAt ?? 0) - now) / 1000));
  const expired = Boolean(challenge && now >= challenge.expiresAt);
  useEffect(() => {
    if (!challenge) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);
  useEffect(() => {
    if (!loading && challenge) codeInput.current?.focus();
  }, [challenge, loading]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading || !identity || expired) return;
    if (challenge && !isEmailCode(code)) return;
    setError("");
    try {
      if (challenge) await auth.verifyCode(code);
      else {
        await auth.beginLogin(email, password);
        setShowPassword(false);
      }
    } catch (failure) {
      setError(identityMessage(failure));
      setCode("");
      requestAnimationFrame(() => (challenge ? codeInput : emailInput).current?.focus());
    } finally {
      setPassword("");
    }
  }

  async function resend() {
    if (!challenge || resendIn || loading) return;
    setCode("");
    setError("");
    try { await auth.resendCode(); }
    catch (failure) { setError(identityMessage(failure)); }
  }

  if (auth.session) return <Navigate to={auth.isAdmin ? "/admin" : "/account"} replace />;
  return <section className="owner-login-shell" aria-labelledby="owner-sign-in">
    <form className="owner-login owner-sign-in" onSubmit={submit} aria-busy={loading}>
      <header className="owner-sign-in-header">
        <X1Mark size="lg" />
        <h1 id="owner-sign-in">{challenge ? "Check your inbox" : "Sign in to X1 Publishing"}</h1>
        <p>{challenge ? "The code request was accepted. Enter the code from the newest email."
          : "Enter your email and password. We’ll then email you a verification code."}</p>
      </header>
      <fieldset disabled={loading || !identity}>
        <legend className="sr-only">{challenge ? "Step 2 of 2 · Email verification" : "Step 1 of 2 · Publishing credentials"}</legend>
        {challenge ? <label>Verification code<input ref={codeInput} className="owner-otp" inputMode="numeric" pattern="[0-9]{6,10}"
          maxLength={10} autoComplete="one-time-code" required value={code} aria-describedby="owner-code-address"
          onChange={event => setCode(event.target.value.replace(/\D/g, ""))}
          onPaste={event => {
            const pasted = event.clipboardData.getData("text").replace(/[\s-]/g, "");
            if (!isEmailCode(pasted)) return;
            event.preventDefault();
            setCode(pasted);
          }} /></label>
          : <>
            <label>Email address<input ref={emailInput} name="email" autoCapitalize="none" spellCheck={false} type="email" autoComplete="username" maxLength={254}
              required value={email} onChange={event => setEmail(event.target.value)} /></label>
            <label htmlFor="publishing-password">Password</label>
            <div className="owner-password">
              <input id="publishing-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required
                value={password} onChange={event => setPassword(event.target.value)} />
              <button type="button" aria-pressed={showPassword} className="owner-password-toggle" aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(visible => !visible)}>
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </>}
        {challenge && <p className="owner-code-address" id="owner-code-address"><Mail size={15} aria-hidden="true" />{challenge.email.slice(0,1)}•••@{challenge.email.split("@").pop()}</p>}
        {challenge && !expired && <>
          <p className="owner-login-message">Time remaining {Math.max(0,Math.ceil((challenge.expiresAt-now)/1000))}s. Use the latest code in this tab.</p>
          <details className="owner-login-message">
            <summary>Didn't receive a code?</summary>
            <p>Check the address above and your spam folder. Delivery is unconfirmed. Request one replacement after the countdown. If it still does not arrive, ask the site owner to check mail delivery for the request at {new Date(challenge.expiresAt - otpEntryWindow).toISOString().slice(0, 19).replace("T", " ")} UTC. Never share your code.</p>
          </details>
        </>}
        {expired && <p role="status" className="owner-login-message">This code has expired. Request a new code to continue.</p>}
        <button className="owner-submit" disabled={challenge ? expired || !isEmailCode(code) : !email.trim() || !password}>
          {loading ? "Please wait…" : challenge ? "Verify and sign in" : "Continue"}
          {!loading && <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </fieldset>
      {!challenge && !loading && <div className="owner-login-actions"><Link to="/account/recovery/">Forgot your password?</Link></div>}
      {challenge && !expired && !auth.canResend && <p className="owner-login-message">You can still use your latest code. After refreshing, a new code requires your password again.</p>}
      {challenge && <div className="owner-login-actions">
        <button type="button" disabled={loading || resendIn > 0} onClick={() => void resend()}>
          {resendIn ? `Resend in ${resendIn}s` : auth.canResend ? "Resend code" : "Restart with password"}
        </button>
        <button type="button" disabled={loading} onClick={() => {
          auth.resetChallenge();
          setCode("");
          setError("");
          requestAnimationFrame(() => emailInput.current?.focus());
        }}>Use a different email</button>
      </div>}
      {error && <p role="alert" className="owner-login-message">{error}</p>}
      {auth.notice && !error && <p role="status" className="owner-login-message">{auth.notice}</p>}
      {state?.passwordSaved && !challenge && !error && !auth.notice &&
        <p role="status" className="owner-login-message">Password saved. Sign in with your new password.</p>}
      {!identity && <p role="status" className="owner-login-message">Sign-in is temporarily unavailable.</p>}
    </form>
  </section>;
}
