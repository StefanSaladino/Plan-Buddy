import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { readAuthReturnPath } from '../../lib/authReturn';

export function ProtectedRoute() {
  const { loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="route-loader" aria-live="polite">
        <span className="route-loader__mark" aria-hidden="true">
          ◇
        </span>
        <p>Opening Plan Buddy…</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const pendingReturn = readAuthReturnPath();

  if (pendingReturn && pendingReturn !== location.pathname) {
    return <Navigate to={pendingReturn} replace />;
  }

  return <Outlet />;
}
