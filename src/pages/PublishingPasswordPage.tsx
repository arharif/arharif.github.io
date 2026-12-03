import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { X1Mark } from "@/components/branding/X1Mark";
import { isEmailCode, recoveryIdentity, recoveryRequestKey } from "@/lib/authClient";
import { safeStorage } from "@/lib/storage";
import { supabaseRest } from "@/lib/supabase";

const requestWindow = 15 * 60_000;

export default function PublishingPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState<string>(typeof location.state?.email === "string" ? location.state.email : "");
  const [stage, setStage] = useState<"request" | "verify" | "password">("request");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const processed = useRef(false);

  async function approve(candidate: Session) {
    const valid = await supabaseRest<boolean>(
      "rpc/x1_can_set_publishing_password", { method: "POST", body: "{}" }, candidate.access_token,
    );
    if (!valid) {
      await recoveryIdentity!.auth.signOut({ scope: "local" });
      throw new Error("Invalid recovery session.");
    }
    setSession(candidate);
    setStage("password");
  }

  useEffect(() => {
    if (processed.current || !recoveryIdentity) return;
    const params = new URLSearchParams(window.location.search);
    const callback = params.get("code");
    if (!callback && !params.has("error")) return;
    processed.current = true;
    setBusy(true);
    void (async () => {
      try {
        const requestedAt = Number(safeStorage.get(recoveryRequestKey));
        if (!callback || Date.now() - requestedAt > requestWindow) throw new Error();
        const { data, error } = await recoveryIdentity.auth.exchangeCodeForSession(callback);
        if (error || !data.session) throw error ?? new Error();
        await approve(data.session);
      } catch {
        setError("This link could not be opened. Request a fresh email and open it in the same browser.");
      } finally {
        window.history.replaceState(window.history.state, "", window.location.pathname);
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
      if (stage === "request") {
        const address = email.trim().toLowerCase();
        safeStorage.set(recoveryRequestKey, String(Date.now()));
        const { error } = await recoveryIdentity.auth.resetPasswordForEmail(address, {
          redirectTo: window.location.origin + "/account/recovery",
        });
        if (error) throw error;
        setEmail(address);
        setStage("verify");
      } else if (stage === "verify") {
        if (!isEmailCode(code)) return;
        const { data, error } = await recoveryIdentity.auth.verifyOtp({ email, token: code, type: "recovery" });
        if (error || !data.session) throw error ?? new Error();
        await approve(data.session);
      } else if (session && password.length >= 12) {
        const valid = await supabaseRest<boolean>(
          "rpc/x1_can_set_publishing_password", { method: "POST", body: "{}" }, session.access_token,
        );
        if (!valid) {
          await recoveryIdentity.auth.signOut({ scope: "local" });
          setSession(null);
          setStage("request");
          setError("This setup session expired. Request a new email.");
          return;
        }
        const { error } = await recoveryIdentity.auth.updateUser({ password });
        if (error) throw error;
        await recoveryIdentity.auth.signOut({ scope: "local" });
        safeStorage.remove(recoveryRequestKey);
        navigate("/login", { replace: true, state: { email: session.user.email, passwordSaved: true } });
      }
    } catch (failure) {
      const status = (failure as {status?: number} | null)?.status;
      setError(status === 429 ? "Please wait a minute before requesting another email."
        : stage === "password" ? "The password could not be saved. Choose a different password with at least 12 characters."
        : stage === "verify" ? "The code could not be verified. Use the newest email."
        : "The setup email could not be sent. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="owner-login-shell" aria-labelledby="publishing-password-title">
    <form className="owner-login owner-sign-in" onSubmit={submit} aria-busy={busy}>
      <header className="owner-sign-in-header">
        <X1Mark size="lg" />
        <h1 id="publishing-password-title">{stage === "request" ? "Set or reset your password" : stage === "verify" ? "Check your inbox" : "Choose a password"}</h1>
        <p>{stage === "request" ? "Enter your publishing email to receive a setup link."
          : stage === "verify" ? "Open the link in the same browser, or enter a code if your email contains one."
          : "Use at least 12 characters. You’ll use this password with an emailed code to sign in."}</p>
      </header>
      <fieldset disabled={busy || !recoveryIdentity}>
        {stage === "request" && <label>Email address<input type="email" autoComplete="username" required maxLength={254}
          value={email} onChange={event => setEmail(event.target.value)} /></label>}
        {stage === "verify" && <label>Code from your email<input type="text" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6,10}" maxLength={10} required value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ""))} /></label>}
        {stage === "password" && <label>New password<input type="password" autoComplete="new-password" required minLength={12}
          value={password} onChange={event => setPassword(event.target.value)} /></label>}
        <button className="owner-submit" disabled={stage === "verify" && !isEmailCode(code)}>
          {busy ? "Please wait…" : stage === "request" ? "Send setup email" : stage === "verify" ? "Verify code" : "Save password"}
        </button>
      </fieldset>
      <div className="owner-login-actions">
        <Link to="/login">Back to sign-in</Link>
        {stage === "verify" && <button type="button" disabled={busy} onClick={() => { setStage("request"); setCode(""); setError(""); }}>
          Request a new email
        </button>}
      </div>
      {error && <p role="alert" className="owner-login-message">{error}</p>}
    </form>
  </section>;
}
