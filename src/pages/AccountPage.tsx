import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

export default function AccountPage() {
  const location = useLocation();
  const { session, isAdmin, logout } = useAuth();
  return <section className="mx-auto max-w-xl py-16">
    <div className="owner-login glass rounded-2xl p-6">
      <h1 className="text-2xl font-semibold">Your X1 account</h1>
      {location.state?.accessDenied && <p role="status" className="mt-3">Publishing Studio requires administrator access.</p>}
      <dl className="my-5 grid gap-2"><dt className="text-muted">Email</dt><dd className="break-all">{session?.user.email}</dd>
        <dt className="text-muted">Access</dt><dd>{isAdmin ? "Administrator" : "Registered user"}</dd></dl>
      <nav aria-label="Account destinations" className="flex flex-wrap gap-4"><Link to="/x1-academic">X1 Academic</Link><Link to="/games">X1 Arcade</Link>{isAdmin && <Link to="/admin">Publishing Studio</Link>}</nav>
      <button className="mt-6" type="button" onClick={() => void logout()}>Sign out</button>
    </div>
  </section>;
}
