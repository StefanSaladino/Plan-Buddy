import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export function PublicOnlyRoute() {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <main className="route-loader" aria-live="polite">
        <span className="route-loader__mark" aria-hidden="true">
          ◇
        </span>
        <p>Checking your session…</p>
      </main>
    );
  }

  return user ? <Navigate to="/" replace /> : <Outlet />;
}
