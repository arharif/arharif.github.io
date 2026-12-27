import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { X1Mark } from "@/components/branding/X1Mark";
import { recoveryIdentity } from "@/lib/authClient";
import { hasRecentPasswordRequest, recoveryRequestKey, safeStorage } from "@/lib/storage";
import { supabaseRest } from "@/lib/supabase";

const canSetPassword = (session: Session) => supabaseRest<boolean>(
  "rpc/x1_can_set_publishing_password", { method: "POST", body: "{}" }, session.access_token,
);

export default function PublishingPasswordPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>(typeof state?.email === "string" ? state.email : "");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [visible, show] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const processedLink = useRef(false);

  useEffect(() => {
    if (processedLink.current || !recoveryIdentity) return;
    const params = new URLSearchParams(location.search);
    const callback = params.get("code");
    const fragment = new URLSearchParams(location.hash.slice(1));
    const returningFromEmail = params.has("code") || params.has("error") ||
      fragment.has("error") || fragment.has("access_token");
    processedLink.current = true;
    if (returningFromEmail) window.history.replaceState(window.history.state, "", location.pathname);
    setBusy(true);
    void (async () => {
      try {
        if (returningFromEmail && (!callback || !hasRecentPasswordRequest())) throw new Error();
        const result = callback
          ? await recoveryIdentity.auth.exchangeCodeForSession(callback)
          : await recoveryIdentity.auth.getSession();
        const candidate = result.data.session;
        if (result.error) throw result.error;
        if (!candidate && !returningFromEmail) return;
        if (!candidate || !await canSetPassword(candidate)) throw new Error();
        setSession(candidate);
        safeStorage.remove(recoveryRequestKey);
      } catch {
        await recoveryIdentity.auth.signOut({ scope: "local" }).catch(() => undefined);
        setError(returningFromEmail
          ? "This link could not be opened. Request a fresh email and open it in the same browser."
          : "This setup session expired. Request a new email.");
      } finally {
        setBusy(false);
      }
    })();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !recoveryIdentity) return;
    setBusy(true);
    setError("");
    try {
      if (!session) {
        const requested = String(Date.now());
        safeStorage.set(recoveryRequestKey, requested);
        if (safeStorage.get(recoveryRequestKey) !== requested) {
          setError("Allow site storage in this browser to request a recovery link.");
          return;
        }
        const { error } = await recoveryIdentity.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: window.location.origin + "/account/recovery/",
        });
        if (error && !["user_not_found", "email_not_confirmed", "user_banned"].includes(error.code ?? "")) throw error;
        setSent(true);
        return;
      }
      if (!await canSetPassword(session)) {
        await recoveryIdentity.auth.signOut({ scope: "local" });
        setSession(null);
        setError("This setup session expired. Request a new email.");
        return;
      }
      const { error } = await recoveryIdentity.auth.updateUser({ password });
      if (error) throw error;
      const logout = await recoveryIdentity.auth.signOut({ scope: "global" });
      if (logout.error) {
        setSession(null);
        setError("Password saved, but global sign-out was not confirmed. Close this browser and contact the account administrator.");
        return;
      }
      navigate("/login", { replace: true, state: { email: session.user.email, passwordSaved: true } });
    } catch (failure) {
      const status = (failure as {status?: number} | null)?.status;
      setError(status === 429 ? "Wait a minute before requesting another email."
        : session ? "The password could not be saved. Try a different password with at least 12 characters."
        : "The email could not be sent. Try again shortly.");
    } finally {
      show(false);
      setPassword("");
      setBusy(false);
    }
  }

  return <section className="owner-login-shell" aria-labelledby="publishing-password-title">
    <form className="owner-login owner-sign-in" onSubmit={submit} aria-busy={busy}>
      <header className="owner-sign-in-header">
        <X1Mark size="lg" />
        <h1 id="publishing-password-title">{session ? "Choose a password" : sent ? "Check your inbox" : "Set or reset your password"}</h1>
        <p>{session ? "Saving will sign you out on all devices. Use at least 12 characters. You’ll use this password with an emailed code to sign in."
          : sent ? "If the address is approved, you’ll receive a setup link. Open it in this browser."
          : "Enter your publishing email to receive a secure setup link."}</p>
      </header>
      {!sent || session ? <fieldset disabled={busy || !recoveryIdentity}>
        {session ? <><label>New password<input name="password" type={visible?"text":"password"} autoComplete="new-password" required minLength={12}
          value={password} onChange={event => setPassword(event.target.value)} /></label>
          <button type="button" aria-pressed={visible} onClick={()=>show(!visible)}>{visible?"Hide password":"Show password"}</button></>
          : <label>Email address<input type="email" autoComplete="username" required maxLength={254}
            value={email} onChange={event => setEmail(event.target.value)} /></label>}
        <button className="owner-submit">{busy ? "Please wait…" : session ? "Save password" : "Send setup email"}</button>
      </fieldset> : null}
      <div className="owner-login-actions">
        <Link to="/login">Back to sign-in</Link>
        {sent && !session && <button type="button" onClick={() => setSent(false)}>Request a new link</button>}
      </div>
      {!recoveryIdentity && <p role="status">Password recovery is temporarily unavailable.</p>}
      {error && <p role="alert" className="owner-login-message">{error}</p>}
    </form>
  </section>;
}
