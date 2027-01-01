import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

export default function AccountPage() {
  const location = useLocation();
  const { session, isAdmin, logout } = useAuth();
  return <section className="owner-login-shell">
    <div className="owner-login owner-sign-in">
      <h1 className="text-2xl font-semibold">Your X1 account</h1>
      {location.state?.accessDenied && <p role="status" className="mt-3">Publishing Studio requires administrator access.</p>}
      <dl className="my-5 grid gap-2"><dt className="text-muted">Email</dt><dd className="break-all">{session?.user.email}</dd>
        <dt className="text-muted">Access</dt><dd>{isAdmin ? "Administrator" : "Registered user"}</dd></dl>
      <p>Learning and games work as a guest. Workspaces, preferences and progress stay in this browser. Signing in does not back them up or sync them across devices. Only approved administrators can publish.</p>
      <nav aria-label="Account destinations" className="flex flex-wrap gap-4"><Link to="/x1-academic">X1 Academic</Link><Link to="/games">X1 Arcade</Link>{isAdmin && <Link to="/admin">Publishing Studio</Link>}</nav>
      <button className="owner-submit" type="button" onClick={() => void logout()}>Sign out</button>
    </div>
  </section>;
}
