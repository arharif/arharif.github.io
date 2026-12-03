import { ReactElement } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export function ProtectedRoute({ children, administrator = true }: { children: ReactElement; administrator?: boolean }) {
  const { session, isAdmin, loading } = useAuth();

  if (loading && !session) return <p role="status">Verifying your session…</p>;
  if (!session) return <Navigate to="/login" replace />;

  if (administrator && !isAdmin) return <Navigate to="/account" state={{ accessDenied: true }} replace />;
  return children;
}
